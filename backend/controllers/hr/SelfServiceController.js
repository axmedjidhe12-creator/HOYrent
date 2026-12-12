// Employee self-service: every route acts only on the employee record linked to the signed-in user.
const express = require('express');
const { Op } = require('sequelize');
const route = express.Router();
const db = require('../../database');
const verifyRoles = require('../../middlewares/verifyRoles');
const Roles = require('../../roles');
const Employee = require('../../models/Employee');
const HrDepartment = require('../../models/HrDepartment');
const HrPosition = require('../../models/HrPosition');
const HrAttendance = require('../../models/HrAttendance');
const HrAttendanceCorrection = require('../../models/HrAttendanceCorrection');
const HrLeaveType = require('../../models/HrLeaveType');
const HrLeaveRequest = require('../../models/HrLeaveRequest');
const HrPayrollItem = require('../../models/HrPayrollItem');
const HrPayrollRun = require('../../models/HrPayrollRun');
const HrLoan = require('../../models/HrLoan');
const HrLoanRepayment = require('../../models/HrLoanRepayment');
const HrEmployeeDocument = require('../../models/HrEmployeeDocument');
const HrOnboardingTask = require('../../models/HrOnboardingTask');
const { HR, HrError, handle, stamp, getAuthEmployee } = require('../../utils/hr/hrAccess');
const { audit, diff } = require('../../utils/hr/hrAudit');
const { presentEmployee } = require('../../utils/hr/employeePresenter');
const { getSettings } = require('../../utils/hr/hrSettings');
const { submitLeave, cancelLeave, respondLeave } = require('../../utils/hr/leaveRequests');
const { requestLoan } = require('../../utils/hr/loanRequests');
const { notifyPermissionHolders, notifyEmployee } = require('../../utils/hr/hrNotify');
const { sendPrivateFile } = require('../../utils/hr/hrFiles');
const { scheduleFor, evaluateAttendance, today, nowTime, addDays } = require('../../utils/hr/workCalendar');
const { balancesFor, currentYear } = require('./LeaveController');
const v = require('../../utils/hr/validate');

route.use(verifyRoles(Roles.hr_selfRoles));

const me = (req) => getAuthEmployee(req, { required: true });

const settingsFor = (employee) => getSettings(employee.record_company_id, employee.record_client_id);

const owned = (req, employee) => ({
    ...stamp(req),
    record_company_id: employee.record_company_id,
    record_client_id: employee.record_client_id,
});

async function ownRecord(Model, req, employee, label) {
    const record = await Model.findOne({ where: { id: v.id(req.params.id, { required: true }), employee_id: employee.id } });
    if (!record) throw new HrError(`${label} not found`, 404);
    return record;
}

// ——— Profile ———
route.get('/', handle(async (req, res) => {
    const found = await me(req);
    const employee = await Employee.findByPk(found.id, {
        include: [
            { model: HrDepartment, as: 'Department', attributes: ['id', 'name'] },
            { model: HrPosition, as: 'Position', attributes: ['id', 'title'] },
            { model: Employee, as: 'Manager' },
        ],
    });
    const settings = await settingsFor(employee);
    const attendanceToday = await HrAttendance.findOne({ where: { employee_id: employee.id, date: today() } });
    res.json({
        employee: presentEmployee(employee, req, { self: true, allowSalary: settings.employees_can_view_salary }),
        today: attendanceToday,
        settings: { canViewSalary: settings.employees_can_view_salary, canCheckIn: settings.employees_can_check_in },
    });
}));

/** Only contact details; employment, salary and identity data are maintained by HR. */
route.put('/', handle(async (req, res) => {
    const employee = await me(req);
    const body = req.body || {};
    const data = {};
    const fields = {
        phone: (x) => v.phone(x),
        alt_phone: (x) => v.phone(x, { field: 'Alternative phone' }),
        email: (x) => v.email(x),
        address: (x) => v.str(x, { field: 'Address' }),
        city: (x) => v.str(x, { field: 'City', max: 100 }),
        emergency_contact_name: (x) => v.str(x, { field: 'Emergency contact name', max: 120 }),
        emergency_contact_relationship: (x) => v.str(x, { field: 'Relationship', max: 60 }),
        emergency_contact_phone: (x) => v.phone(x, { field: 'Emergency phone' }),
    };
    Object.entries(fields).forEach(([key, parse]) => {
        if (body[key] !== undefined) data[key] = parse(body[key]);
    });
    await db.transaction(async (t) => {
        const before = employee.toJSON();
        await employee.update({ ...data, updated_by: req.user.id }, { transaction: t });
        await audit(req, { entity: 'employee', entity_id: employee.id, employee_id: employee.id, action: 'self_update', summary: 'Updated own contact details', changes: diff(before, employee.toJSON(), Object.keys(data)) }, t);
    });
    res.json({ message: 'Profile updated' });
}));

route.get('/photo', handle(async (req, res) => {
    const employee = await me(req);
    if (!employee.photo_key) throw new HrError('No photo uploaded', 404);
    sendPrivateFile(res, employee.photo_key, 'photo', employee.photo_mimetype);
}));

// ——— Attendance ———
route.get('/attendance', handle(async (req, res) => {
    const employee = await me(req);
    const month = /^\d{4}-\d{2}$/.test(req.query.month || '') ? req.query.month : today().slice(0, 7);
    const [records, corrections] = await Promise.all([
        HrAttendance.findAll({
            where: { employee_id: employee.id, date: { [Op.between]: [`${month}-01`, `${month}-31`] } },
            order: [['date', 'DESC']],
        }),
        HrAttendanceCorrection.findAll({ where: { employee_id: employee.id }, order: [['createdAt', 'DESC']], limit: 30 }),
    ]);
    res.json({ month, records, corrections });
}));

async function assertCanCheckIn(employee) {
    const settings = await settingsFor(employee);
    if (!settings.employees_can_check_in) throw new HrError('Self check-in is not enabled. Contact HR.', 403);
    if (employee.isRecordArchived || Employee.SEPARATED_STATUSES.includes(employee.status)) throw new HrError('Your employee record is not active', 403);
    if (employee.join_date && today() < employee.join_date) throw new HrError('Your employment has not started yet');
}

route.post('/check-in', handle(async (req, res) => {
    const found = await me(req);
    await assertCanCheckIn(found);
    const record = await db.transaction(async (t) => {
        const employee = await Employee.findByPk(found.id, { transaction: t, lock: t.LOCK.UPDATE });
        const date = today();
        const existing = await HrAttendance.findOne({ where: { employee_id: employee.id, date }, transaction: t });
        if (existing?.check_in) throw new HrError('You already checked in today');
        if (existing?.status === 'on_leave') throw new HrError('You are on approved leave today');
        const check_in = nowTime();
        const schedule = await scheduleFor(employee, t);
        const evald = evaluateAttendance({ check_in }, schedule);
        const data = { check_in, status: evald.suggestedStatus === 'late' ? 'late' : 'present', late_minutes: evald.late_minutes, source: 'self', recorded_by: req.user.id };
        const saved = existing
            ? await existing.update(data, { transaction: t })
            : await HrAttendance.create({ ...data, employee_id: employee.id, date, ...owned(req, employee) }, { transaction: t });
        await audit(req, { entity: 'attendance', entity_id: saved.id, employee_id: employee.id, action: 'check_in', summary: `${date} ${check_in}` }, t);
        return saved;
    });
    res.json({ message: `Checked in at ${record.check_in}`, record });
}));

route.post('/check-out', handle(async (req, res) => {
    const found = await me(req);
    await assertCanCheckIn(found);
    const record = await db.transaction(async (t) => {
        const employee = await Employee.findByPk(found.id, { transaction: t, lock: t.LOCK.UPDATE });
        const existing = await HrAttendance.findOne({ where: { employee_id: employee.id, date: today() }, transaction: t });
        if (!existing?.check_in) throw new HrError('You have not checked in today');
        if (existing.check_out) throw new HrError('You already checked out today');
        const check_out = nowTime();
        const schedule = await scheduleFor(employee, t);
        const evald = evaluateAttendance({ check_in: existing.check_in, check_out }, schedule);
        await existing.update({ check_out, break_minutes: evald.break_minutes, worked_minutes: evald.worked_minutes }, { transaction: t });
        await audit(req, { entity: 'attendance', entity_id: existing.id, employee_id: employee.id, action: 'check_out', summary: `${existing.date} ${check_out}` }, t);
        return existing;
    });
    res.json({ message: `Checked out at ${record.check_out}`, record });
}));

route.post('/corrections', handle(async (req, res) => {
    const employee = await me(req);
    const body = req.body || {};
    const date = v.date(body.date, { field: 'Date', required: true });
    if (date > today()) throw new HrError('You cannot correct a future date');
    if (date < addDays(today(), -62)) throw new HrError('Corrections can only be requested for the last two months. Contact HR.');
    const requested_check_in = v.time(body.check_in, { field: 'Check-in' });
    const requested_check_out = v.time(body.check_out, { field: 'Check-out' });
    const requested_status = v.oneOf(body.status, ['present', 'late', 'half_day', 'off_day'], { field: 'Status' });
    if (!requested_check_in && !requested_check_out && !requested_status) throw new HrError('Say what should be corrected');
    if (requested_check_in && requested_check_out && requested_check_out < requested_check_in) throw new HrError('Check-out time cannot be before check-in time');
    const reason = v.text(body.reason, { field: 'Reason', required: true });
    const pending = await HrAttendanceCorrection.findOne({ where: { employee_id: employee.id, date, status: 'pending' } });
    if (pending) throw new HrError('A correction for this date is already waiting for review');
    const attendance = await HrAttendance.findOne({ where: { employee_id: employee.id, date } });
    if (attendance?.source === 'leave') throw new HrError('That day is approved leave');
    await db.transaction(async (t) => {
        const created = await HrAttendanceCorrection.create(
            { employee_id: employee.id, attendance_id: attendance?.id ?? null, date, requested_check_in, requested_check_out, requested_status, reason, ...owned(req, employee) },
            { transaction: t }
        );
        await audit(req, { entity: 'attendance_correction', entity_id: created.id, employee_id: employee.id, action: 'request', summary: `${date}: ${reason}` }, t);
    });
    const message = `${employee.first_name} ${employee.last_name} requested an attendance correction for ${date}`;
    if (employee.manager_id) await notifyEmployee(req, employee.manager_id, { message, link: '/hr/attendance' });
    await notifyPermissionHolders(req, { permissions: [HR.ATT_MANAGE], message, link: '/hr/attendance' });
    res.json({ message: 'Correction requested' });
}));

route.post('/corrections/:id/cancel', handle(async (req, res) => {
    const employee = await me(req);
    const correction = await ownRecord(HrAttendanceCorrection, req, employee, 'Correction');
    if (correction.status !== 'pending') throw new HrError('Only a pending request can be cancelled');
    await correction.update({ status: 'cancelled' });
    await audit(req, { entity: 'attendance_correction', entity_id: correction.id, employee_id: employee.id, action: 'cancel' });
    res.json({ message: 'Request cancelled' });
}));

// ——— Leave ———
route.get('/leave', handle(async (req, res) => {
    const employee = await me(req);
    const [types, requests, balances] = await Promise.all([
        HrLeaveType.findAll({ where: { record_company_id: employee.record_company_id, is_active: true }, order: [['name', 'ASC']] }),
        HrLeaveRequest.findAll({
            where: { employee_id: employee.id },
            include: [{ model: HrLeaveType, as: 'LeaveType', attributes: ['id', 'name'] }],
            order: [['createdAt', 'DESC']],
            limit: 100,
        }),
        currentYear(req).then((year) => balancesFor(req, [employee], year)),
    ]);
    res.json({ types, requests, balances });
}));

route.post('/leave', handle(async (req, res) => {
    const employee = await me(req);
    const request = await submitLeave(req, employee.id);
    res.json({ message: 'Leave request submitted', request });
}));

route.post('/leave/:id/cancel', handle(async (req, res) => {
    const employee = await me(req);
    const request = await ownRecord(HrLeaveRequest, req, employee, 'Leave request');
    await cancelLeave(req, request.id, { asApprover: false });
    res.json({ message: 'Leave request cancelled' });
}));

route.post('/leave/:id/respond', handle(async (req, res) => {
    const employee = await me(req);
    const request = await ownRecord(HrLeaveRequest, req, employee, 'Leave request');
    await respondLeave(req, request.id);
    res.json({ message: 'Response sent' });
}));

// ——— Payslips ———
route.get('/payslips', handle(async (req, res) => {
    const employee = await me(req);
    const rows = await HrPayrollItem.findAll({
        where: { employee_id: employee.id, published_at: { [Op.ne]: null } },
        include: [{ model: HrPayrollRun, as: 'Run', attributes: ['id', 'reference', 'start_date', 'end_date', 'payment_date'] }],
        order: [['published_at', 'DESC']],
    });
    res.json(rows);
}));

// ——— Loans ———
route.get('/loans', handle(async (req, res) => {
    const employee = await me(req);
    const rows = await HrLoan.findAll({
        where: { employee_id: employee.id },
        include: [{ model: HrLoanRepayment, as: 'Repayments' }],
        order: [['createdAt', 'DESC']],
    });
    res.json(rows);
}));

route.post('/loans', handle(async (req, res) => {
    const employee = await me(req);
    const loan = await requestLoan(req, employee.id);
    res.json({ message: 'Application submitted', loan });
}));

route.post('/loans/:id/cancel', handle(async (req, res) => {
    const employee = await me(req);
    const loan = await ownRecord(HrLoan, req, employee, 'Loan');
    if (loan.status !== 'pending') throw new HrError('Only a pending application can be cancelled');
    await loan.update({ status: 'cancelled', updated_by: req.user.id });
    await audit(req, { entity: 'loan', entity_id: loan.id, employee_id: employee.id, action: 'cancel' });
    res.json({ message: 'Application cancelled' });
}));

// ——— Documents ———
route.get('/documents', handle(async (req, res) => {
    const employee = await me(req);
    const rows = await HrEmployeeDocument.findAll({
        where: { employee_id: employee.id, visible_to_employee: true, isRecordArchived: false },
        attributes: ['id', 'document_type', 'title', 'issue_date', 'expiry_date', 'original_name', 'createdAt'],
        order: [['createdAt', 'DESC']],
    });
    res.json(rows);
}));

route.get('/documents/:id/download', handle(async (req, res) => {
    const employee = await me(req);
    const document = await ownRecord(HrEmployeeDocument, req, employee, 'Document');
    if (!document.visible_to_employee || document.isRecordArchived) throw new HrError('Document not found', 404);
    sendPrivateFile(res, document.storage_key, document.original_name, document.mimetype);
}));

// ——— Onboarding ———
route.get('/onboarding', handle(async (req, res) => {
    const employee = await me(req);
    res.json(await HrOnboardingTask.findAll({ where: { employee_id: employee.id }, order: [['due_date', 'ASC']] }));
}));

module.exports = route;
