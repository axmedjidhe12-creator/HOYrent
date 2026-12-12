const express = require('express');
const { Op } = require('sequelize');
const route = express.Router();
const db = require('../../database');
const verifyRoles = require('../../middlewares/verifyRoles');
const Roles = require('../../roles');
const Employee = require('../../models/Employee');
const HrAttendance = require('../../models/HrAttendance');
const HrAttendanceCorrection = require('../../models/HrAttendanceCorrection');
const HrWorkSchedule = require('../../models/HrWorkSchedule');
const HrHoliday = require('../../models/HrHoliday');
const HrLeaveRequest = require('../../models/HrLeaveRequest');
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
const { audit, diff } = require('../../utils/hr/hrAudit');
const { notifyEmployee } = require('../../utils/hr/hrNotify');
const { scheduleFor, evaluateAttendance, today, holidaySet, parseWorkDays, workingDates } = require('../../utils/hr/workCalendar');
const v = require('../../utils/hr/validate');

const ATT_SCOPE = { hrPermission: [HR.ATT_VIEW, HR.ATT_MANAGE] };
const EMP_INCLUDE = { model: Employee, as: 'Employee', attributes: ['id', 'code', 'first_name', 'last_name', 'department_id'] };

async function approvedLeaveOn(employeeId, date, transaction) {
    return HrLeaveRequest.findOne({
        where: { employee_id: employeeId, status: 'approved', start_date: { [Op.lte]: date }, end_date: { [Op.gte]: date } },
        transaction,
    });
}

/** Validate an attendance payload against the schedule, employment dates and approved leave. */
async function buildRecord(employee, body, transaction) {
    const date = v.date(body.date, { field: 'Date', required: true });
    if (date > today()) throw new HrError('Attendance cannot be recorded for a future date');
    if (employee.join_date && date < String(employee.join_date).slice(0, 10)) throw new HrError(`${employee.first_name} was not yet employed on ${date}`);
    if (employee.separation_date && date > String(employee.separation_date).slice(0, 10)) throw new HrError(`${employee.first_name} had left on ${date}`);
    const check_in = v.time(body.check_in, { field: 'Check-in' });
    const check_out = v.time(body.check_out, { field: 'Check-out' });
    if (check_out && !check_in) throw new HrError('Check-in time is required when check-out is given');
    if (check_out && check_out < check_in) throw new HrError('Check-out time cannot be before check-in time');
    const schedule = await scheduleFor(employee, transaction);
    const evald = evaluateAttendance({ check_in, check_out, break_minutes: body.break_minutes }, schedule);
    let status = v.oneOf(body.status, HrAttendance.STATUSES, { field: 'Status' });
    if (!status) status = check_in ? evald.suggestedStatus : 'absent';
    if (['absent', 'on_leave', 'holiday', 'weekend', 'off_day'].includes(status) && check_in) {
        throw new HrError(`A ${status.replace('_', ' ')} record cannot have check-in times`);
    }
    const leave = await approvedLeaveOn(employee.id, date, transaction);
    if (leave && ['absent', 'half_day', 'late', 'present'].includes(status) && !check_in) {
        throw new HrError('The employee is on approved leave that day; the day is already recorded as leave');
    }
    if (status === 'on_leave' && !leave) throw new HrError('There is no approved leave for this employee on that date');
    return {
        employee_id: employee.id,
        date,
        check_in,
        check_out,
        break_minutes: evald.break_minutes,
        worked_minutes: evald.worked_minutes,
        late_minutes: status === 'late' || status === 'present' ? evald.late_minutes : 0,
        status,
        leave_request_id: leave && status === 'on_leave' ? leave.id : null,
        notes: v.text(body.notes, { field: 'Notes' }),
    };
}

async function loadEmployee(req, id, transaction) {
    const employee = await Employee.findOne({ where: { id: v.id(id, { field: 'Employee', required: true }), ...scopeWhere(req) }, transaction });
    if (!employee) throw new HrError('Employee not found');
    if (employee.isRecordArchived) throw new HrError('This employee is archived');
    return employee;
}

// ——— Records ———
route.get(
    '/',
    verifyRoles(Roles.hr_attendance_viewRoles),
    handle(async (req, res) => {
        const p = pageParams(req, 50);
        const where = { ...scopeWhere(req), ...(await employeeFilter(req, 'employee_id', ATT_SCOPE)) };
        const from = v.date(req.query.date_from, { field: 'From' });
        const to = v.date(req.query.date_to, { field: 'To' });
        if (from || to) where.date = { ...(from ? { [Op.gte]: from } : {}), ...(to ? { [Op.lte]: to } : {}) };
        if (req.query.employee_id) where[Op.and] = [...(where[Op.and] || []), { employee_id: v.id(req.query.employee_id) }];
        if (req.query.status) where.status = v.oneOf(req.query.status, HrAttendance.STATUSES);
        const include = [{ ...EMP_INCLUDE }];
        if (req.query.department_id) include[0] = { ...EMP_INCLUDE, where: { department_id: v.id(req.query.department_id) }, required: true };
        const result = await HrAttendance.findAndCountAll({ where, include, order: [['date', 'DESC'], ['employee_id', 'ASC']], limit: p.limit, offset: p.offset });
        res.json(paged(result, p));
    })
);

route.post(
    '/',
    verifyRoles(Roles.hr_attendance_manageRoles),
    handle(async (req, res) => {
        const record = await db.transaction(async (t) => {
            const employee = await loadEmployee(req, req.body?.employee_id, t);
            const data = await buildRecord(employee, req.body || {}, t);
            const existing = await HrAttendance.findOne({ where: { employee_id: employee.id, date: data.date }, transaction: t });
            if (existing) throw new HrError(`Attendance for ${employee.first_name} on ${data.date} already exists. Edit that record instead.`);
            const created = await HrAttendance.create({ ...data, source: 'manual', recorded_by: req.user.id, ...stamp(req) }, { transaction: t });
            await audit(req, { entity: 'attendance', entity_id: created.id, employee_id: employee.id, action: 'create', summary: `${data.date}: ${data.status}` }, t);
            return created;
        });
        res.json({ message: 'Attendance recorded', record });
    })
);

/** Bulk registration for one date. Existing records are skipped, not overwritten. */
route.post(
    '/bulk',
    verifyRoles(Roles.hr_attendance_manageRoles),
    handle(async (req, res) => {
        const date = v.date(req.body?.date, { field: 'Date', required: true });
        const rows = Array.isArray(req.body?.records) ? req.body.records : [];
        if (!rows.length) throw new HrError('No attendance rows were submitted');
        if (rows.length > 500) throw new HrError('Submit at most 500 rows at a time');
        const result = { created: 0, skipped: [] };
        await db.transaction(async (t) => {
            for (const row of rows) {
                const employee = await loadEmployee(req, row.employee_id, t);
                const existing = await HrAttendance.findOne({ where: { employee_id: employee.id, date }, transaction: t });
                if (existing) {
                    result.skipped.push({ employee_id: employee.id, reason: 'Already recorded' });
                    continue;
                }
                try {
                    const data = await buildRecord(employee, { ...row, date }, t);
                    await HrAttendance.create({ ...data, source: 'bulk', recorded_by: req.user.id, ...stamp(req) }, { transaction: t });
                    result.created += 1;
                } catch (err) {
                    if (!(err instanceof HrError)) throw err;
                    result.skipped.push({ employee_id: employee.id, reason: err.message });
                }
            }
            await audit(req, { entity: 'attendance', action: 'bulk_create', summary: `${date}: ${result.created} recorded, ${result.skipped.length} skipped` }, t);
        });
        res.json({ message: `${result.created} record(s) saved`, ...result });
    })
);

route.put(
    '/:id',
    verifyRoles(Roles.hr_attendance_manageRoles),
    handle(async (req, res) => {
        const record = await findScoped(HrAttendance, req, req.params.id);
        if (record.source === 'leave') throw new HrError('Leave days are managed from the leave request');
        const reason = v.text(req.body?.reason, { field: 'Correction reason', required: true });
        await db.transaction(async (t) => {
            const employee = await loadEmployee(req, record.employee_id, t);
            const data = await buildRecord(employee, { ...record.toJSON(), ...req.body, date: record.date }, t);
            const before = record.toJSON();
            await record.update({ ...data, source: 'correction', updated_by: req.user.id }, { transaction: t });
            await audit(req, { entity: 'attendance', entity_id: record.id, employee_id: record.employee_id, action: 'correct', summary: reason, changes: diff(before, record.toJSON(), ['check_in', 'check_out', 'status', 'break_minutes']) }, t);
        });
        res.json({ message: 'Attendance updated', record });
    })
);

route.delete(
    '/:id',
    verifyRoles(Roles.hr_attendance_manageRoles),
    handle(async (req, res) => {
        const record = await findScoped(HrAttendance, req, req.params.id);
        if (record.source === 'leave') throw new HrError('Cancel the leave request instead');
        await db.transaction(async (t) => {
            await audit(req, { entity: 'attendance', entity_id: record.id, employee_id: record.employee_id, action: 'delete', summary: `${record.date}: ${record.status}` }, t);
            await record.destroy({ transaction: t });
        });
        res.json({ message: 'Attendance record deleted' });
    })
);

/** Monthly summary per employee. */
route.get(
    '/summary',
    verifyRoles(Roles.hr_attendance_viewRoles),
    handle(async (req, res) => {
        const month = /^\d{4}-\d{2}$/.test(req.query.month || '') ? req.query.month : today().slice(0, 7);
        const start = `${month}-01`;
        const end = new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0)).toISOString().slice(0, 10);
        const empWhere = { ...scopeWhere(req), ...(await employeeFilter(req, 'id', ATT_SCOPE)), isRecordArchived: false };
        if (req.query.department_id) empWhere.department_id = v.id(req.query.department_id);
        const employees = await Employee.findAll({ where: empWhere, attributes: ['id', 'code', 'first_name', 'last_name', 'department_id', 'schedule_id', 'record_company_id', 'join_date'], order: [['code', 'ASC']] });
        const ids = employees.map((e) => e.id);
        const [rows] = ids.length
            ? await db.query(
                  `SELECT employee_id, status, COUNT(*) AS c, SUM(worked_minutes) AS worked, SUM(late_minutes) AS late
                   FROM HrAttendances WHERE employee_id IN (:ids) AND date BETWEEN :start AND :end
                   GROUP BY employee_id, status`,
                  { replacements: { ids, start, end } }
              )
            : [[]];
        const companyId = employees[0]?.record_company_id ?? req.tenant?.companyId;
        const holidays = await holidaySet(companyId, start, end);
        const data = [];
        for (const e of employees) {
            const schedule = await scheduleFor(e);
            const workingDays = workingDates(start, end > today() ? today() : end, parseWorkDays(schedule), holidays).length;
            const mine = rows.filter((r) => r.employee_id === e.id);
            const count = (s) => Number(mine.find((r) => r.status === s)?.c || 0);
            const recorded = mine.reduce((s, r) => s + Number(r.c), 0);
            data.push({
                employee_id: e.id,
                code: e.code,
                name: `${e.first_name} ${e.last_name}`,
                department_id: e.department_id,
                working_days: workingDays,
                present: count('present'),
                late: count('late'),
                half_day: count('half_day'),
                absent: count('absent'),
                on_leave: count('on_leave'),
                not_recorded: Math.max(0, workingDays - recorded),
                worked_hours: Math.round(mine.reduce((s, r) => s + Number(r.worked || 0), 0) / 6) / 10,
                late_minutes: mine.reduce((s, r) => s + Number(r.late || 0), 0),
            });
        }
        res.json({ month, start, end, data });
    })
);

// ——— Correction requests ———
route.get(
    '/corrections',
    verifyRoles(Roles.hr_attendance_reviewRoles),
    handle(async (req, res) => {
        const where = { ...scopeWhere(req), ...(await employeeFilter(req, 'employee_id', { hrPermission: HR.ATT_MANAGE })) };
        if (req.query.status) where.status = v.oneOf(req.query.status, ['pending', 'approved', 'rejected', 'cancelled']);
        const rows = await HrAttendanceCorrection.findAll({
            where,
            include: [EMP_INCLUDE, { model: User, as: 'Reviewer', attributes: ['id', 'first_name', 'last_name'] }],
            order: [['createdAt', 'DESC']],
            limit: 300,
        });
        res.json(rows);
    })
);

route.post(
    '/corrections/:id/review',
    verifyRoles(Roles.hr_attendance_reviewRoles),
    handle(async (req, res) => {
        const correction = await findScoped(HrAttendanceCorrection, req, req.params.id);
        if (correction.status !== 'pending') throw new HrError('This correction request was already reviewed');
        await assertEmployeeAccess(req, correction.employee_id, { hrPermission: HR.ATT_MANAGE });
        const self = await getAuthEmployee(req);
        if (self && Number(self.id) === Number(correction.employee_id) && !isSuperAdmin(req)) {
            throw new HrError('You cannot review your own correction request', 403);
        }
        const decision = v.oneOf(req.body?.decision, ['approve', 'reject'], { field: 'Decision', required: true });
        const notes = v.text(req.body?.notes, { field: 'Notes', required: decision === 'reject' });
        await db.transaction(async (t) => {
            if (decision === 'approve') {
                const employee = await loadEmployee(req, correction.employee_id, t);
                const existing = await HrAttendance.findOne({ where: { employee_id: employee.id, date: correction.date }, transaction: t, lock: t.LOCK.UPDATE });
                if (existing?.source === 'leave') throw new HrError('That day is approved leave; cancel the leave instead');
                const data = await buildRecord(
                    employee,
                    {
                        date: correction.date,
                        check_in: correction.requested_check_in ?? existing?.check_in,
                        check_out: correction.requested_check_out ?? existing?.check_out,
                        status: correction.requested_status || undefined,
                        notes: `Correction: ${correction.reason}`,
                    },
                    t
                );
                if (existing) {
                    const before = existing.toJSON();
                    await existing.update({ ...data, source: 'correction', updated_by: req.user.id }, { transaction: t });
                    await audit(req, { entity: 'attendance', entity_id: existing.id, employee_id: employee.id, action: 'correct', summary: `Approved correction #${correction.id}`, changes: diff(before, existing.toJSON(), ['check_in', 'check_out', 'status']) }, t);
                } else {
                    const created = await HrAttendance.create({ ...data, source: 'correction', recorded_by: req.user.id, ...stamp(req) }, { transaction: t });
                    correction.attendance_id = created.id;
                    await audit(req, { entity: 'attendance', entity_id: created.id, employee_id: employee.id, action: 'create', summary: `Approved correction #${correction.id}` }, t);
                }
            }
            correction.status = decision === 'approve' ? 'approved' : 'rejected';
            correction.reviewed_by = req.user.id;
            correction.reviewed_at = new Date();
            correction.review_notes = notes;
            await correction.save({ transaction: t });
            await audit(req, { entity: 'attendance_correction', entity_id: correction.id, employee_id: correction.employee_id, action: correction.status, summary: notes }, t);
        });
        await notifyEmployee(req, correction.employee_id, {
            message: `Your attendance correction for ${correction.date} was ${correction.status}`,
            link: '/my-hr?tab=attendance',
        });
        res.json({ message: `Correction ${correction.status}` });
    })
);

// ——— Work schedules ———
const scheduleRoles = [...Roles.hr_attendance_manageRoles, ...Roles.hr_settingsRoles];

function parseSchedule(body) {
    const days = Array.isArray(body.work_days) ? body.work_days.map(Number) : [];
    if (!days.length || days.some((d) => !Number.isInteger(d) || d < 1 || d > 7)) throw new HrError('Select at least one working day');
    const start_time = v.time(body.start_time, { field: 'Start time', required: true });
    const end_time = v.time(body.end_time, { field: 'End time', required: true });
    if (end_time <= start_time) throw new HrError('End time must be after start time');
    return {
        name: v.str(body.name, { field: 'Name', required: true, max: 80 }),
        work_days: JSON.stringify([...new Set(days)].sort()),
        start_time,
        end_time,
        break_minutes: v.int(body.break_minutes, { field: 'Break minutes', max: 600 }) ?? 0,
        grace_minutes: v.int(body.grace_minutes, { field: 'Grace minutes', max: 240 }) ?? 0,
        is_default: v.bool(body.is_default),
        is_active: v.bool(body.is_active, true),
    };
}

route.get(
    '/schedules',
    verifyRoles([...Roles.hr_attendance_viewRoles, ...Roles.hr_settingsRoles]),
    handle(async (req, res) => {
        res.json(await HrWorkSchedule.findAll({ where: scopeWhere(req), order: [['is_default', 'DESC'], ['name', 'ASC']] }));
    })
);

async function saveSchedule(req, schedule, data) {
    return db.transaction(async (t) => {
        if (data.is_default) {
            await HrWorkSchedule.update({ is_default: false }, { where: { ...scopeWhere(req), ...(schedule ? { id: { [Op.ne]: schedule.id } } : {}) }, transaction: t });
        }
        const saved = schedule
            ? await schedule.update({ ...data, updated_by: req.user.id }, { transaction: t })
            : await HrWorkSchedule.create({ ...data, ...stamp(req) }, { transaction: t });
        await audit(req, { entity: 'work_schedule', entity_id: saved.id, action: schedule ? 'update' : 'create', summary: saved.name }, t);
        return saved;
    });
}

route.post('/schedules', verifyRoles(scheduleRoles), handle(async (req, res) => {
    res.json({ message: 'Schedule created', schedule: await saveSchedule(req, null, parseSchedule(req.body || {})) });
}));

route.put('/schedules/:id', verifyRoles(scheduleRoles), handle(async (req, res) => {
    const schedule = await findScoped(HrWorkSchedule, req, req.params.id);
    const data = parseSchedule({ ...schedule.toJSON(), work_days: JSON.parse(schedule.work_days), ...(req.body || {}) });
    res.json({ message: 'Schedule updated', schedule: await saveSchedule(req, schedule, data) });
}));

// ——— Holidays ———
route.get(
    '/holidays',
    verifyRoles([...Roles.hr_attendance_viewRoles, ...Roles.hr_settingsRoles, ...Roles.hr_leave_viewRoles]),
    handle(async (req, res) => {
        res.json(await HrHoliday.findAll({ where: scopeWhere(req), order: [['date', 'ASC']] }));
    })
);

route.post('/holidays', verifyRoles(scheduleRoles), handle(async (req, res) => {
    const data = {
        name: v.str(req.body?.name, { field: 'Name', required: true, max: 120 }),
        date: v.date(req.body?.date, { field: 'Date', required: true }),
        is_recurring: v.bool(req.body?.is_recurring),
    };
    const holiday = await db.transaction(async (t) => {
        const created = await HrHoliday.create({ ...data, ...stamp(req) }, { transaction: t });
        await audit(req, { entity: 'holiday', entity_id: created.id, action: 'create', summary: `${data.date} ${data.name}` }, t);
        return created;
    });
    res.json({ message: 'Holiday added', holiday });
}));

route.delete('/holidays/:id', verifyRoles(scheduleRoles), handle(async (req, res) => {
    const holiday = await findScoped(HrHoliday, req, req.params.id);
    await db.transaction(async (t) => {
        await audit(req, { entity: 'holiday', entity_id: holiday.id, action: 'delete', summary: `${holiday.date} ${holiday.name}` }, t);
        await holiday.destroy({ transaction: t });
    });
    res.json({ message: 'Holiday removed' });
}));

module.exports = route;
module.exports.buildRecord = buildRecord;
