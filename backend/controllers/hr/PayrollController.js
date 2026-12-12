const express = require('express');
const { Op } = require('sequelize');
const route = express.Router();
const db = require('../../database');
const verifyRoles = require('../../middlewares/verifyRoles');
const Roles = require('../../roles');
const HrPayrollRun = require('../../models/HrPayrollRun');
const HrPayrollItem = require('../../models/HrPayrollItem');
const HrPayrollLine = require('../../models/HrPayrollLine');
const HrSalaryComponent = require('../../models/HrSalaryComponent');
const User = require('../../models/User');
const { HR, HrError, can, isSuperAdmin, handle, scopeWhere, stamp, findScoped, pageParams, paged } = require('../../utils/hr/hrAccess');
const { audit } = require('../../utils/hr/hrAudit');
const {
    addEmployeesToRun,
    calculateRun,
    finalizeRun,
    refreshRunTotals,
    nextRunReference,
} = require('../../utils/hr/payrollService');
const { getSettings } = require('../../utils/hr/hrSettings');
const { notifyPermissionHolders, notifyEmployee } = require('../../utils/hr/hrNotify');
const { parseAmount, toCents, fromCents } = require('../../utils/hr/money');
const { sendExport } = require('../../utils/hr/exporters');
const { today } = require('../../utils/hr/workCalendar');
const { CURRENCIES } = require('../../utils/hr/modelColumns');
const v = require('../../utils/hr/validate');

const RELEASED = ['approved', 'finalized', 'partially_paid', 'paid'];
const USER_ATTRS = ['id', 'first_name', 'last_name'];

/** Users who only view/pay (e.g. Finance) see approved payroll, never drafts. */
const seesDrafts = (req) => isSuperAdmin(req) || can(req, HR.PAY_CREATE, HR.PAY_CALC, HR.PAY_APPROVE, HR.PAY_FINALIZE);

async function loadRun(req, id) {
    const run = await findScoped(HrPayrollRun, req, id);
    if (!seesDrafts(req) && !RELEASED.includes(run.status)) throw new HrError('PayrollRun not found', 404);
    return run;
}

/** Run a mutation with the payroll row locked, so two users cannot change it at once. */
async function withRun(req, id, fn) {
    const found = await loadRun(req, id);
    return db.transaction(async (t) => {
        const run = await HrPayrollRun.findByPk(found.id, { transaction: t, lock: t.LOCK.UPDATE });
        return fn(run, t);
    });
}

const assertEditable = (run) => {
    if (!HrPayrollRun.EDITABLE.includes(run.status)) {
        throw new HrError(`A ${run.status.replace('_', ' ')} payroll cannot be modified`);
    }
};

/** Any change to the content of a run invalidates its calculation and review. */
async function backToDraft(run, userId, t) {
    await refreshRunTotals(run, t);
    run.status = 'draft';
    run.reviewed_by = null;
    run.reviewed_at = null;
    run.updated_by = userId;
    await run.save({ transaction: t });
}

const log = (req, run, action, summary, t, changes) =>
    audit(req, { entity: 'payroll_run', entity_id: run.id, action, summary: `${run.reference}: ${summary}`, changes }, t);

function parsePeriod(body) {
    const period_type = v.oneOf(body.period_type, HrPayrollRun.PERIOD_TYPES, { field: 'Period type' }) || 'monthly';
    const start_date = v.date(body.start_date, { field: 'Start date', required: true });
    const end_date = v.date(body.end_date, { field: 'End date', required: true });
    if (end_date < start_date) throw new HrError('End date cannot be before start date');
    const length = Math.round((Date.parse(end_date) - Date.parse(start_date)) / 86400000) + 1;
    if (period_type === 'weekly' && length !== 7) throw new HrError('A weekly period must be 7 days');
    if (period_type === 'biweekly' && length !== 14) throw new HrError('A biweekly period must be 14 days');
    if (period_type === 'monthly') {
        const last = new Date(Date.UTC(Number(start_date.slice(0, 4)), Number(start_date.slice(5, 7)), 0)).toISOString().slice(0, 10);
        if (!start_date.endsWith('-01') || end_date !== last) throw new HrError('A monthly period must run from the first to the last day of one month');
    }
    if (length > 62) throw new HrError('A payroll period cannot be longer than two months');
    // Daily-rate maths is based on one month, so a period may not straddle two.
    if (period_type !== 'monthly' && start_date.slice(0, 7) !== end_date.slice(0, 7) && period_type === 'custom') {
        throw new HrError('A custom period must start and end in the same month');
    }
    return { period_type, start_date, end_date };
}

route.get('/', verifyRoles(Roles.hr_payroll_viewRoles), handle(async (req, res) => {
    const p = pageParams(req);
    const where = { ...scopeWhere(req) };
    if (req.query.status) where.status = v.oneOf(req.query.status, HrPayrollRun.STATUSES);
    if (!seesDrafts(req)) where.status = where.status && RELEASED.includes(where.status) ? where.status : { [Op.in]: RELEASED };
    if (req.query.currency) where.currency = v.oneOf(req.query.currency, CURRENCIES);
    const year = v.int(req.query.year, { field: 'Year', min: 2000, max: 2100 });
    if (year) where.start_date = { [Op.between]: [`${year}-01-01`, `${year}-12-31`] };
    const result = await HrPayrollRun.findAndCountAll({ where, order: [['start_date', 'DESC'], ['id', 'DESC']], limit: p.limit, offset: p.offset });
    res.json(paged(result, p));
}));

route.post('/', verifyRoles(Roles.hr_payroll_createRoles), handle(async (req, res) => {
    const body = req.body || {};
    const period = parsePeriod(body);
    const payment_date = v.date(body.payment_date, { field: 'Payment date' });
    const owner = stamp(req);
    const settings = await getSettings(owner.record_company_id, owner.record_client_id);
    const currency = v.oneOf(body.currency, CURRENCIES, { field: 'Currency' }) || settings.default_currency;
    const employeeIds = v.ids(body.employee_ids, { field: 'Employees' });

    const result = await db.transaction(async (t) => {
        // Serialise run creation per company so references and overlap checks stay correct.
        await db.query('SELECT id FROM HrSettings WHERE id = ? FOR UPDATE', { replacements: [settings.id], transaction: t });
        const reference = await nextRunReference(owner.record_company_id, period.start_date, t);
        const run = await HrPayrollRun.create(
            {
                ...period,
                reference,
                name: v.str(body.name, { field: 'Name', max: 160 }) || `Payroll ${period.start_date} – ${period.end_date}`,
                payment_date,
                currency,
                notes: v.text(body.notes, { field: 'Notes' }),
                prepared_by: req.user.id,
                ...owner,
            },
            { transaction: t }
        );
        const added = await addEmployeesToRun(run, { employeeIds: employeeIds.length ? employeeIds : null, transaction: t, userId: req.user.id });
        if (!added.added.length) {
            const why = added.skipped.slice(0, 3).map((s) => `${s.name || s.employee_id}: ${s.reason}`).join('; ');
            throw new HrError(`No employees can be included in this payroll${why ? ` (${why})` : ''}`);
        }
        await refreshRunTotals(run, t);
        await run.save({ transaction: t });
        await log(req, run, 'create', `${added.added.length} employee(s)`, t);
        return { run, ...added };
    });
    res.json({ message: 'Payroll created', id: result.run.id, run: result.run, skipped: result.skipped });
}));

route.get('/:id', verifyRoles(Roles.hr_payroll_viewRoles), handle(async (req, res) => {
    const run = await loadRun(req, req.params.id);
    const full = await HrPayrollRun.findByPk(run.id, {
        include: ['PreparedBy', 'ReviewedBy', 'ApprovedBy', 'FinalizedBy'].map((as) => ({ model: User, as, attributes: USER_ATTRS })),
    });
    const items = await HrPayrollItem.findAll({ where: { payroll_run_id: run.id }, order: [['employee_code', 'ASC']] });
    res.json({ ...full.toJSON(), items });
}));

route.put('/:id', verifyRoles(Roles.hr_payroll_createRoles), handle(async (req, res) => {
    await withRun(req, req.params.id, async (run, t) => {
        assertEditable(run);
        const body = req.body || {};
        if (body.name !== undefined) run.name = v.str(body.name, { field: 'Name', required: true, max: 160 });
        if (body.payment_date !== undefined) run.payment_date = v.date(body.payment_date, { field: 'Payment date' });
        if (body.notes !== undefined) run.notes = v.text(body.notes, { field: 'Notes' });
        run.updated_by = req.user.id;
        await run.save({ transaction: t });
        await log(req, run, 'update', 'details updated', t);
    });
    res.json({ message: 'Payroll updated' });
}));

route.get('/:id/items/:itemId', verifyRoles(Roles.hr_payroll_viewRoles), handle(async (req, res) => {
    const run = await loadRun(req, req.params.id);
    const item = await HrPayrollItem.findOne({ where: { id: v.id(req.params.itemId), payroll_run_id: run.id } });
    if (!item) throw new HrError('PayrollItem not found', 404);
    const lines = await HrPayrollLine.findAll({ where: { payroll_item_id: item.id }, order: [['type', 'DESC'], ['id', 'ASC']] });
    res.json({ ...item.toJSON(), lines });
}));

route.post('/:id/employees', verifyRoles(Roles.hr_payroll_createRoles), handle(async (req, res) => {
    const employeeIds = v.ids(req.body?.employee_ids, { field: 'Employees' });
    const result = await withRun(req, req.params.id, async (run, t) => {
        assertEditable(run);
        const out = await addEmployeesToRun(run, { employeeIds: employeeIds.length ? employeeIds : null, transaction: t, userId: req.user.id });
        if (out.added.length) await backToDraft(run, req.user.id, t);
        await log(req, run, 'add_employees', `${out.added.length} added`, t);
        return out;
    });
    res.json({ message: `${result.added.length} employee(s) added`, ...result });
}));

route.delete('/:id/items/:itemId', verifyRoles(Roles.hr_payroll_createRoles), handle(async (req, res) => {
    await withRun(req, req.params.id, async (run, t) => {
        assertEditable(run);
        const item = await HrPayrollItem.findOne({ where: { id: v.id(req.params.itemId), payroll_run_id: run.id }, transaction: t });
        if (!item) throw new HrError('PayrollItem not found', 404);
        await HrPayrollLine.destroy({ where: { payroll_item_id: item.id }, transaction: t });
        const name = item.employee_name;
        await item.destroy({ transaction: t });
        await backToDraft(run, req.user.id, t);
        await log(req, run, 'remove_employee', `${name} removed`, t);
    });
    res.json({ message: 'Employee removed from payroll' });
}));

/** Controlled manual adjustment: always carries a reason and is audited. */
route.post('/:id/items/:itemId/adjustments', verifyRoles(Roles.hr_payroll_calculateRoles), handle(async (req, res) => {
    const body = req.body || {};
    const type = v.oneOf(body.type, ['earning', 'deduction'], { field: 'Type', required: true });
    const categories = HrSalaryComponent.CATEGORIES[type].filter((c) => !HrSalaryComponent.SYSTEM_CATEGORIES.includes(c));
    const category = v.oneOf(body.category, categories, { field: 'Category', required: true });
    const name = v.str(body.name, { field: 'Description', required: true, max: 160 });
    const notes = v.text(body.notes, { field: 'Reason', required: true });
    let value;
    try {
        value = parseAmount(body.amount, { allowZero: false });
    } catch (err) {
        throw new HrError(err.message);
    }
    await withRun(req, req.params.id, async (run, t) => {
        assertEditable(run);
        const item = await HrPayrollItem.findOne({ where: { id: v.id(req.params.itemId), payroll_run_id: run.id }, transaction: t });
        if (!item) throw new HrError('PayrollItem not found', 404);
        await HrPayrollLine.create(
            {
                payroll_item_id: item.id,
                payroll_run_id: run.id,
                employee_id: item.employee_id,
                code: 'ADJ',
                name,
                type,
                category,
                amount: value,
                source: 'adjustment',
                notes,
                ...stamp(req),
                record_company_id: run.record_company_id,
                record_client_id: run.record_client_id,
            },
            { transaction: t }
        );
        await backToDraft(run, req.user.id, t);
        await log(req, run, 'adjustment', `${type} ${value} for ${item.employee_name}: ${notes}`, t);
    });
    res.json({ message: 'Adjustment added. Recalculate the payroll.' });
}));

route.delete('/:id/adjustments/:lineId', verifyRoles(Roles.hr_payroll_calculateRoles), handle(async (req, res) => {
    await withRun(req, req.params.id, async (run, t) => {
        assertEditable(run);
        const line = await HrPayrollLine.findOne({ where: { id: v.id(req.params.lineId), payroll_run_id: run.id, source: 'adjustment' }, transaction: t });
        if (!line) throw new HrError('Adjustment not found', 404);
        await log(req, run, 'remove_adjustment', `${line.type} ${line.amount} (${line.name})`, t);
        await line.destroy({ transaction: t });
        await backToDraft(run, req.user.id, t);
    });
    res.json({ message: 'Adjustment removed. Recalculate the payroll.' });
}));

route.post('/:id/calculate', verifyRoles(Roles.hr_payroll_calculateRoles), handle(async (req, res) => {
    const run = await withRun(req, req.params.id, async (run, t) => {
        await calculateRun(run, { transaction: t, userId: req.user.id });
        await log(req, run, 'calculate', `net ${run.currency} ${run.total_net}`, t);
        return run;
    });
    res.json({ message: 'Payroll calculated', run });
}));

route.post('/:id/submit', verifyRoles(Roles.hr_payroll_calculateRoles), handle(async (req, res) => {
    const run = await withRun(req, req.params.id, async (run, t) => {
        if (run.status !== 'calculated') throw new HrError('Only a calculated payroll can be submitted for review');
        const negative = await HrPayrollItem.count({ where: { payroll_run_id: run.id, net_salary: { [Op.lt]: 0 } }, transaction: t });
        if (negative) throw new HrError('Some employees have negative net pay. Fix them before submitting.');
        run.status = 'under_review';
        run.reviewed_by = req.user.id;
        run.reviewed_at = new Date();
        await run.save({ transaction: t });
        await log(req, run, 'submit', 'submitted for approval', t);
        return run;
    });
    await notifyPermissionHolders(req, { permissions: [HR.PAY_APPROVE], message: `Payroll ${run.reference} is waiting for approval`, link: `/hr/payroll/${run.id}` });
    res.json({ message: 'Submitted for approval' });
}));

/** Send back for changes. */
route.post('/:id/return', verifyRoles(Roles.hr_payroll_approveRoles), handle(async (req, res) => {
    const reason = v.text(req.body?.reason, { field: 'Reason', required: true });
    const run = await withRun(req, req.params.id, async (run, t) => {
        if (!['under_review', 'approved'].includes(run.status)) throw new HrError('Only a payroll under review or approved can be returned');
        run.status = 'calculated';
        run.approved_by = null;
        run.approved_at = null;
        await run.save({ transaction: t });
        await log(req, run, 'return', reason, t);
        return run;
    });
    await notifyPermissionHolders(req, { permissions: [HR.PAY_CALC], message: `Payroll ${run.reference} was returned: ${reason}`, link: `/hr/payroll/${run.id}` });
    res.json({ message: 'Payroll returned' });
}));

route.post('/:id/approve', verifyRoles(Roles.hr_payroll_approveRoles), handle(async (req, res) => {
    const run = await withRun(req, req.params.id, async (run, t) => {
        if (run.status !== 'under_review') throw new HrError('Only a payroll under review can be approved');
        const settings = await getSettings(run.record_company_id, run.record_client_id, t);
        if (settings.require_payroll_dual_control && Number(run.prepared_by) === Number(req.user.id)) {
            throw new HrError('A different person must approve a payroll you prepared (dual control)', 403);
        }
        run.status = 'approved';
        run.approved_by = req.user.id;
        run.approved_at = new Date();
        await run.save({ transaction: t });
        await log(req, run, 'approve', `approved ${run.currency} ${run.total_net}`, t);
        return run;
    });
    await notifyPermissionHolders(req, { permissions: [HR.PAY_FINALIZE], message: `Payroll ${run.reference} was approved and can be finalised`, link: `/hr/payroll/${run.id}` });
    res.json({ message: 'Payroll approved' });
}));

route.post('/:id/finalize', verifyRoles(Roles.hr_payroll_finalizeRoles), handle(async (req, res) => {
    const { run, employeeIds } = await withRun(req, req.params.id, async (run, t) => {
        await finalizeRun(run, { transaction: t, userId: req.user.id });
        await log(req, run, 'finalize', 'finalised; payslips published', t);
        const items = await HrPayrollItem.findAll({ where: { payroll_run_id: run.id }, attributes: ['employee_id'], transaction: t });
        return { run, employeeIds: items.map((i) => i.employee_id) };
    });
    for (const id of employeeIds) {
        await notifyEmployee(req, id, { message: `Your payslip for ${run.start_date} – ${run.end_date} is available`, link: '/my-hr?tab=payslips' });
    }
    await notifyPermissionHolders(req, { permissions: [HR.PAY_PAY], message: `Payroll ${run.reference} is ready for payment`, link: `/hr/payroll/${run.id}` });
    res.json({ message: 'Payroll finalised' });
}));

/**
 * Record salary payments made outside the system (bank, mobile money, cash).
 * body: { item_ids?: [] | payments?: [{item_id, amount}], reference, paid_at }
 * Without amounts the remaining net pay is recorded.
 */
route.post('/:id/payments', verifyRoles(Roles.hr_payroll_payRoles), handle(async (req, res) => {
    const body = req.body || {};
    const reference = v.str(body.reference, { field: 'Payment reference', required: true, max: 120 });
    const paidAt = v.date(body.paid_at, { field: 'Payment date' }) || today();
    if (paidAt > today()) throw new HrError('Payment date cannot be in the future');
    const requested = Array.isArray(body.payments) && body.payments.length
        ? body.payments.map((p) => ({ item_id: v.id(p.item_id, { field: 'Item', required: true }), amount: p.amount }))
        : v.ids(body.item_ids, { field: 'Employees' }).map((item_id) => ({ item_id }));
    if (!requested.length) throw new HrError('Select at least one employee to pay');
    if (new Set(requested.map((r) => r.item_id)).size !== requested.length) throw new HrError('An employee appears twice in the payment');

    const run = await withRun(req, req.params.id, async (run, t) => {
        if (!['finalized', 'partially_paid'].includes(run.status)) throw new HrError('Payments can only be recorded for a finalised payroll');
        let total = 0;
        for (const row of requested) {
            const item = await HrPayrollItem.findOne({ where: { id: row.item_id, payroll_run_id: run.id }, transaction: t, lock: t.LOCK.UPDATE });
            if (!item) throw new HrError('PayrollItem not found', 404);
            const due = toCents(item.net_salary) - toCents(item.paid_amount);
            if (due <= 0) throw new HrError(`${item.employee_name} is already fully paid`);
            let pay = due;
            if (row.amount !== undefined && row.amount !== null && row.amount !== '') {
                try {
                    pay = toCents(parseAmount(row.amount, { allowZero: false }));
                } catch (err) {
                    throw new HrError(err.message);
                }
                if (pay > due) throw new HrError(`Payment for ${item.employee_name} exceeds the ${fromCents(due)} still due`);
            }
            total += pay;
            await item.update(
                {
                    paid_amount: fromCents(toCents(item.paid_amount) + pay),
                    payment_status: pay === due ? 'paid' : 'unpaid',
                    payment_reference: [item.payment_reference, reference].filter(Boolean).join(', ').slice(0, 250),
                    paid_at: new Date(paidAt),
                    paid_by: req.user.id,
                },
                { transaction: t }
            );
        }
        await refreshRunTotals(run, t);
        const open = await HrPayrollItem.count({ where: { payroll_run_id: run.id, payment_status: 'unpaid', net_salary: { [Op.gt]: 0 } }, transaction: t });
        run.status = open ? 'partially_paid' : 'paid';
        await run.save({ transaction: t });
        await log(req, run, 'payment', `${run.currency} ${fromCents(total)} to ${requested.length} employee(s), ref ${reference}`, t);
        return run;
    });
    res.json({ message: 'Payment recorded', status: run.status });
}));

route.post('/:id/cancel', verifyRoles([...Roles.hr_payroll_createRoles, ...Roles.hr_payroll_approveRoles]), handle(async (req, res) => {
    const reason = v.text(req.body?.reason, { field: 'Reason', required: true });
    await withRun(req, req.params.id, async (run, t) => {
        if (![...HrPayrollRun.EDITABLE, 'approved'].includes(run.status)) {
            throw new HrError('A finalised or paid payroll cannot be cancelled. Correct it with an adjustment in the next payroll.');
        }
        if (run.status === 'approved' && !can(req, HR.PAY_APPROVE) && !isSuperAdmin(req)) {
            throw new HrError('Only an approver can cancel an approved payroll', 403);
        }
        run.status = 'cancelled';
        run.cancelled_by = req.user.id;
        run.cancelled_at = new Date();
        run.cancel_reason = reason;
        await run.save({ transaction: t });
        await log(req, run, 'cancel', reason, t);
    });
    res.json({ message: 'Payroll cancelled' });
}));

const EXPORT_COLUMNS = [
    { label: 'Code', key: 'employee_code', width: 60 },
    { label: 'Employee', key: 'employee_name', width: 150 },
    { label: 'Department', key: 'department_name', width: 100 },
    { label: 'Basic', key: 'prorated_basic', width: 70, align: 'right' },
    { label: 'Earnings', key: 'total_earnings', width: 70, align: 'right' },
    { label: 'Deductions', key: 'total_deductions', width: 70, align: 'right' },
    { label: 'Net', key: 'net_salary', width: 70, align: 'right' },
    { label: 'Paid', key: 'paid_amount', width: 70, align: 'right' },
    { label: 'Status', key: 'payment_status', width: 50 },
];

route.get('/:id/export', verifyRoles(Roles.hr_payroll_viewRoles), handle(async (req, res) => {
    const run = await loadRun(req, req.params.id);
    const items = await HrPayrollItem.findAll({ where: { payroll_run_id: run.id }, order: [['employee_code', 'ASC']], raw: true });
    sendExport(res, {
        format: ['pdf', 'xlsx'].includes(req.query.format) ? req.query.format : 'csv',
        filename: `payroll-${run.reference}`,
        title: `Payroll ${run.reference}`,
        subtitle: `${run.start_date} to ${run.end_date} · ${run.currency} · ${run.status.replace('_', ' ')} · net ${run.total_net}${run.contains_estimates ? ' · contains estimated figures' : ''}`,
        columns: EXPORT_COLUMNS,
        rows: items,
    });
}));

module.exports = route;
