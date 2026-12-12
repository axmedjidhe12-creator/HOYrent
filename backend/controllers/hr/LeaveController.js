const express = require('express');
const { Op } = require('sequelize');
const route = express.Router();
const db = require('../../database');
const verifyRoles = require('../../middlewares/verifyRoles');
const Roles = require('../../roles');
const Employee = require('../../models/Employee');
const HrLeaveType = require('../../models/HrLeaveType');
const HrLeaveRequest = require('../../models/HrLeaveRequest');
const HrLeaveBalance = require('../../models/HrLeaveBalance');
const HrLeaveBalanceTransaction = require('../../models/HrLeaveBalanceTransaction');
const HrEmployeeDocument = require('../../models/HrEmployeeDocument');
const User = require('../../models/User');
const {
    HR,
    HrError,
    isSuperAdmin,
    handle,
    scopeWhere,
    stamp,
    findScoped,
    getAuthEmployee,
    employeeFilter,
    assertEmployeeAccess,
    pageParams,
    paged,
} = require('../../utils/hr/hrAccess');
const { audit } = require('../../utils/hr/hrAudit');
const { ensureBalance, accruedOf, availableOf, leaveYearOf } = require('../../utils/hr/leaveService');
const { submitLeave, decideLeave, cancelLeave } = require('../../utils/hr/leaveRequests');
const { getSettings } = require('../../utils/hr/hrSettings');
const { sendPrivateFile } = require('../../utils/hr/hrFiles');
const { notifyEmployee } = require('../../utils/hr/hrNotify');
const { today } = require('../../utils/hr/workCalendar');
const v = require('../../utils/hr/validate');

const ACCESS = { hrPermission: HR.LEAVE_VIEW };
const EMP_ATTRS = ['id', 'code', 'first_name', 'last_name', 'department_id'];

async function assertNotOwn(req, employeeId) {
    if (isSuperAdmin(req)) return;
    const self = await getAuthEmployee(req);
    if (self && Number(self.id) === Number(employeeId)) throw new HrError('You cannot decide on your own leave', 403);
}

// ——— Leave types ———
route.get(
    '/types',
    verifyRoles([...Roles.hr_leave_viewRoles, ...Roles.hr_leave_requestRoles, ...Roles.hr_settingsRoles]),
    handle(async (req, res) => {
        res.json(await HrLeaveType.findAll({ where: scopeWhere(req), order: [['name', 'ASC']] }));
    })
);

function parseType(body) {
    return {
        name: v.str(body.name, { field: 'Name', required: true, max: 120 }),
        code: v.str(body.code, { field: 'Code', required: true, max: 30 }).toUpperCase().replace(/\s+/g, '_'),
        description: v.text(body.description, { field: 'Description' }),
        is_paid: v.bool(body.is_paid, true),
        annual_entitlement_days: v.num(body.annual_entitlement_days, { field: 'Annual entitlement', max: 366 }) ?? 0,
        accrual_method: v.oneOf(body.accrual_method, ['annual', 'monthly'], { field: 'Accrual' }) || 'annual',
        tracks_balance: v.bool(body.tracks_balance, true),
        requires_document: v.bool(body.requires_document),
        allow_carry_forward: v.bool(body.allow_carry_forward),
        max_carry_forward_days: v.num(body.max_carry_forward_days, { field: 'Maximum carry forward', max: 366 }),
        is_active: v.bool(body.is_active, true),
    };
}

route.post('/types', verifyRoles(Roles.hr_leave_configRoles), handle(async (req, res) => {
    const data = parseType(req.body || {});
    const type = await db.transaction(async (t) => {
        const created = await HrLeaveType.create({ ...data, ...stamp(req) }, { transaction: t });
        await audit(req, { entity: 'leave_type', entity_id: created.id, action: 'create', summary: created.name }, t);
        return created;
    });
    res.json({ message: 'Leave type created', type });
}));

route.put('/types/:id', verifyRoles(Roles.hr_leave_configRoles), handle(async (req, res) => {
    const type = await findScoped(HrLeaveType, req, req.params.id);
    const data = parseType({ ...type.toJSON(), ...(req.body || {}) });
    await db.transaction(async (t) => {
        await type.update({ ...data, updated_by: req.user.id }, { transaction: t });
        await audit(req, { entity: 'leave_type', entity_id: type.id, action: 'update', summary: type.name }, t);
    });
    res.json({ message: 'Leave type updated', type });
}));

// ——— Requests ———
route.get(
    '/requests',
    verifyRoles(Roles.hr_leave_viewRoles),
    handle(async (req, res) => {
        const p = pageParams(req);
        const where = { ...scopeWhere(req), ...(await employeeFilter(req, 'employee_id', ACCESS)) };
        if (req.query.employee_id) where[Op.and] = [...(where[Op.and] || []), { employee_id: v.id(req.query.employee_id) }];
        if (req.query.status) where.status = v.oneOf(req.query.status, HrLeaveRequest.STATUSES);
        if (req.query.leave_type_id) where.leave_type_id = v.id(req.query.leave_type_id);
        const from = v.date(req.query.date_from, { field: 'From' });
        const to = v.date(req.query.date_to, { field: 'To' });
        if (from) where.end_date = { [Op.gte]: from };
        if (to) where.start_date = { [Op.lte]: to };
        const employeeInclude = { model: Employee, as: 'Employee', attributes: EMP_ATTRS };
        if (req.query.department_id) {
            employeeInclude.where = { department_id: v.id(req.query.department_id) };
            employeeInclude.required = true;
        }
        const include = [
            employeeInclude,
            { model: HrLeaveType, as: 'LeaveType', attributes: ['id', 'name', 'is_paid'] },
            { model: User, as: 'Reviewer', attributes: ['id', 'first_name', 'last_name'] },
        ];
        const result = await HrLeaveRequest.findAndCountAll({ where, include, order: [['createdAt', 'DESC']], limit: p.limit, offset: p.offset });
        res.json(paged(result, p));
    })
);

/** Register a request on behalf of an employee (HR or their manager). */
route.post(
    '/requests',
    verifyRoles(Roles.hr_leave_approveRoles),
    handle(async (req, res) => {
        const employee = await findScoped(Employee, req, req.body?.employee_id);
        await assertEmployeeAccess(req, employee.id, ACCESS);
        const request = await submitLeave(req, employee.id);
        res.json({ message: 'Leave request submitted', request });
    })
);

route.post(
    '/requests/:id/decision',
    verifyRoles(Roles.hr_leave_approveRoles),
    handle(async (req, res) => {
        const request = await findScoped(HrLeaveRequest, req, req.params.id);
        await assertEmployeeAccess(req, request.employee_id, ACCESS);
        await assertNotOwn(req, request.employee_id);
        const result = await decideLeave(req, request.id);
        res.json({ message: `Leave request ${result.request.status.replace('_', ' ')}`, ...result });
    })
);

route.post(
    '/requests/:id/cancel',
    verifyRoles(Roles.hr_leave_approveRoles),
    handle(async (req, res) => {
        const request = await findScoped(HrLeaveRequest, req, req.params.id);
        await assertEmployeeAccess(req, request.employee_id, ACCESS);
        await assertNotOwn(req, request.employee_id);
        await cancelLeave(req, request.id, { asApprover: true });
        await notifyEmployee(req, request.employee_id, { message: `Your leave (${request.start_date} - ${request.end_date}) was cancelled`, link: '/my-hr?tab=leave' });
        res.json({ message: 'Leave request cancelled' });
    })
);

route.get(
    '/requests/:id/document',
    verifyRoles(Roles.hr_leave_viewRoles),
    handle(async (req, res) => {
        const request = await findScoped(HrLeaveRequest, req, req.params.id);
        await assertEmployeeAccess(req, request.employee_id, ACCESS);
        const document = request.document_id
            ? await HrEmployeeDocument.findOne({ where: { id: request.document_id, employee_id: request.employee_id } })
            : null;
        if (!document) throw new HrError('No supporting document', 404);
        sendPrivateFile(res, document.storage_key, document.original_name, document.mimetype);
    })
);

// ——— Balances ———
async function currentYear(req) {
    const settings = await getSettings(req.tenant?.companyId ?? null, req.tenant?.clientId ?? null);
    return leaveYearOf(today(), settings.leave_year_start_month);
}

/** Balances of every active, balance-tracked leave type for the given employees. */
async function balancesFor(req, employees, year) {
    const rows = [];
    for (const employee of employees) {
        const { leave_year_start_month: startMonth } = await getSettings(employee.record_company_id, employee.record_client_id);
        const types = await HrLeaveType.findAll({ where: { record_company_id: employee.record_company_id, is_active: true, tracks_balance: true }, order: [['name', 'ASC']] });
        await db.transaction(async (t) => {
            for (const type of types) {
                const b = await ensureBalance(employee, type, year, { transaction: t, userId: req.user.id });
                const pending = await HrLeaveRequest.sum('days', {
                    where: { employee_id: employee.id, leave_type_id: type.id, status: { [Op.in]: ['pending', 'info_requested'] } },
                    transaction: t,
                });
                rows.push({
                    id: b.id,
                    employee_id: employee.id,
                    employee_code: employee.code,
                    employee_name: `${employee.first_name} ${employee.last_name}`,
                    leave_type_id: type.id,
                    leave_type: type.name,
                    year,
                    entitled: Number(b.entitled),
                    accrued: accruedOf(b, type, startMonth),
                    carried_forward: Number(b.carried_forward),
                    adjusted: Number(b.adjusted),
                    used: Number(b.used),
                    pending: Number(pending || 0),
                    remaining: availableOf(b, type, startMonth),
                });
            }
        });
    }
    return rows;
}

route.get(
    '/balances',
    verifyRoles(Roles.hr_leave_viewRoles),
    handle(async (req, res) => {
        const p = pageParams(req, 20);
        const year = v.int(req.query.year, { field: 'Year', min: 2000, max: 2100 }) ?? (await currentYear(req));
        const where = { ...scopeWhere(req), ...(await employeeFilter(req, 'id', ACCESS)), isRecordArchived: false };
        if (req.query.employee_id) where[Op.and] = [{ id: v.id(req.query.employee_id) }];
        if (req.query.department_id) where.department_id = v.id(req.query.department_id);
        const { rows, count } = await Employee.findAndCountAll({ where, order: [['code', 'ASC']], limit: p.limit, offset: p.offset });
        const out = paged({ rows: await balancesFor(req, rows, year), count }, p);
        res.json({ ...out, year });
    })
);

route.get(
    '/balances/:id/transactions',
    verifyRoles(Roles.hr_leave_viewRoles),
    handle(async (req, res) => {
        const balance = await findScoped(HrLeaveBalance, req, req.params.id);
        await assertEmployeeAccess(req, balance.employee_id, ACCESS);
        res.json(await HrLeaveBalanceTransaction.findAll({ where: { balance_id: balance.id }, order: [['id', 'ASC']] }));
    })
);

/** Manual adjustment (positive or negative) with a mandatory reason. */
route.post(
    '/balances/adjust',
    verifyRoles(Roles.hr_leave_configRoles),
    handle(async (req, res) => {
        const employee = await findScoped(Employee, req, req.body?.employee_id);
        await assertEmployeeAccess(req, employee.id, ACCESS);
        await assertNotOwn(req, employee.id);
        const type = await findScoped(HrLeaveType, req, req.body?.leave_type_id);
        if (Number(type.record_company_id) !== Number(employee.record_company_id)) throw new HrError('LeaveType not found', 404);
        const days = v.num(req.body?.days, { field: 'Days', min: -366, max: 366, required: true });
        if (!days) throw new HrError('The adjustment cannot be zero');
        const reason = v.text(req.body?.reason, { field: 'Reason', required: true });
        const year = v.int(req.body?.year, { field: 'Year', min: 2000, max: 2100 }) ?? (await currentYear(req));
        await db.transaction(async (t) => {
            const balance = await ensureBalance(employee, type, year, { transaction: t, userId: req.user.id });
            balance.adjusted = Math.round((Number(balance.adjusted) + days) * 100) / 100;
            balance.updated_by = req.user.id;
            await balance.save({ transaction: t });
            await HrLeaveBalanceTransaction.create(
                {
                    balance_id: balance.id,
                    employee_id: employee.id,
                    leave_type_id: type.id,
                    year,
                    type: 'adjustment',
                    days,
                    reason,
                    ...stamp(req),
                    record_company_id: employee.record_company_id,
                    record_client_id: employee.record_client_id,
                },
                { transaction: t }
            );
            await audit(req, { entity: 'leave_balance', entity_id: balance.id, employee_id: employee.id, action: 'adjust', summary: `${type.name} ${year}: ${days > 0 ? '+' : ''}${days} day(s). ${reason}` }, t);
        });
        res.json({ message: 'Balance adjusted' });
    })
);

module.exports = route;
module.exports.balancesFor = balancesFor;
module.exports.currentYear = currentYear;
