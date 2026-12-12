const express = require('express');
const { Op } = require('sequelize');
const route = express.Router();
const db = require('../../database');
const verifyRoles = require('../../middlewares/verifyRoles');
const Roles = require('../../roles');
const Employee = require('../../models/Employee');
const HrLoan = require('../../models/HrLoan');
const HrLoanRepayment = require('../../models/HrLoanRepayment');
const { HrError, isSuperAdmin, handle, scopeWhere, stamp, findScoped, getAuthEmployee, pageParams, paged } = require('../../utils/hr/hrAccess');
const { audit } = require('../../utils/hr/hrAudit');
const { requestLoan, assertAffordable } = require('../../utils/hr/loanRequests');
const { notifyEmployee } = require('../../utils/hr/hrNotify');
const { parseAmount, toCents, fromCents } = require('../../utils/hr/money');
const { today } = require('../../utils/hr/workCalendar');
const v = require('../../utils/hr/validate');

const EMP = { model: Employee, as: 'Employee', attributes: ['id', 'code', 'first_name', 'last_name', 'department_id'] };

async function assertNotOwn(req, employeeId) {
    if (isSuperAdmin(req)) return;
    const self = await getAuthEmployee(req);
    if (self && Number(self.id) === Number(employeeId)) throw new HrError('You cannot process your own loan', 403);
}

/** Lock the loan row so disbursement and repayments cannot be applied twice. */
async function withLoan(req, id, fn) {
    const found = await findScoped(HrLoan, req, id);
    await assertNotOwn(req, found.employee_id);
    return db.transaction(async (t) => {
        const loan = await HrLoan.findByPk(found.id, { transaction: t, lock: t.LOCK.UPDATE });
        return fn(loan, t);
    });
}

route.get('/', verifyRoles(Roles.hr_loanRoles), handle(async (req, res) => {
    const p = pageParams(req);
    const where = { ...scopeWhere(req) };
    if (req.query.status) where.status = v.oneOf(req.query.status, HrLoan.STATUSES);
    if (req.query.employee_id) where.employee_id = v.id(req.query.employee_id);
    const result = await HrLoan.findAndCountAll({ where, include: [EMP], order: [['createdAt', 'DESC']], limit: p.limit, offset: p.offset });
    res.json(paged(result, p));
}));

route.get('/:id', verifyRoles(Roles.hr_loanRoles), handle(async (req, res) => {
    const loan = await findScoped(HrLoan, req, req.params.id, { include: [EMP] });
    const repayments = await HrLoanRepayment.findAll({ where: { loan_id: loan.id }, order: [['date', 'ASC'], ['id', 'ASC']] });
    res.json({ ...loan.toJSON(), repayments });
}));

route.post('/', verifyRoles(Roles.hr_loanRoles), handle(async (req, res) => {
    const employee = await findScoped(Employee, req, req.body?.employee_id);
    const loan = await requestLoan(req, employee.id);
    res.json({ message: 'Application recorded', loan });
}));

route.post('/:id/decision', verifyRoles(Roles.hr_loanRoles), handle(async (req, res) => {
    const decision = v.oneOf(req.body?.decision, ['approve', 'reject'], { field: 'Decision', required: true });
    const notes = v.text(req.body?.notes, { field: 'Notes', required: decision === 'reject' });
    const loan = await withLoan(req, req.params.id, async (loan, t) => {
        if (loan.status !== 'pending') throw new HrError(`This application is already ${loan.status}`);
        if (decision === 'approve') {
            const employee = await Employee.findByPk(loan.employee_id, { transaction: t });
            await assertAffordable(employee, toCents(loan.installment_amount), { excludeId: loan.id, transaction: t });
        }
        loan.status = decision === 'approve' ? 'approved' : 'rejected';
        loan.reviewed_by = req.user.id;
        loan.reviewed_at = new Date();
        loan.review_notes = notes;
        await loan.save({ transaction: t });
        await audit(req, { entity: 'loan', entity_id: loan.id, employee_id: loan.employee_id, action: loan.status, summary: notes }, t);
        return loan;
    });
    await notifyEmployee(req, loan.employee_id, { message: `Your ${loan.type} application was ${loan.status}`, link: '/my-hr?tab=loans' });
    res.json({ message: `Application ${loan.status}` });
}));

route.post('/:id/disburse', verifyRoles(Roles.hr_loanRoles), handle(async (req, res) => {
    const method = v.oneOf(req.body?.method, Employee.PAYMENT_METHODS, { field: 'Disbursement method', required: true });
    const reference = v.str(req.body?.reference, { field: 'Reference', required: true, max: 120 });
    const startDate = v.date(req.body?.repayment_start_date, { field: 'Repayment start date' });
    const loan = await withLoan(req, req.params.id, async (loan, t) => {
        if (loan.status !== 'approved') throw new HrError('Only an approved application can be disbursed');
        loan.status = 'disbursed';
        loan.outstanding_balance = loan.amount;
        loan.disbursed_by = req.user.id;
        loan.disbursed_at = new Date();
        loan.disbursement_method = method;
        loan.disbursement_reference = reference;
        if (startDate) loan.repayment_start_date = startDate;
        await loan.save({ transaction: t });
        await audit(req, { entity: 'loan', entity_id: loan.id, employee_id: loan.employee_id, action: 'disburse', summary: `${loan.currency} ${loan.amount}, ${method} ${reference}` }, t);
        return loan;
    });
    await notifyEmployee(req, loan.employee_id, { message: `Your ${loan.type} of ${loan.currency} ${loan.amount} was disbursed`, link: '/my-hr?tab=loans' });
    res.json({ message: 'Disbursement recorded' });
}));

/** Repayment received outside payroll. */
route.post('/:id/repayments', verifyRoles(Roles.hr_loanRoles), handle(async (req, res) => {
    let pay;
    try {
        pay = toCents(parseAmount(req.body?.amount, { allowZero: false }));
    } catch (err) {
        throw new HrError(err.message);
    }
    const date = v.date(req.body?.date, { field: 'Date' }) || today();
    if (date > today()) throw new HrError('Repayment date cannot be in the future');
    const reference = v.str(req.body?.reference, { field: 'Reference', required: true, max: 120 });
    await withLoan(req, req.params.id, async (loan, t) => {
        if (loan.status !== 'disbursed') throw new HrError('Only a disbursed loan can be repaid');
        const outstanding = toCents(loan.outstanding_balance);
        if (pay > outstanding) throw new HrError(`Only ${loan.currency} ${fromCents(outstanding)} is outstanding`);
        const duplicate = await HrLoanRepayment.findOne({ where: { loan_id: loan.id, reference, source: 'manual' }, transaction: t });
        if (duplicate) throw new HrError('A repayment with this reference was already recorded');
        await HrLoanRepayment.create(
            {
                loan_id: loan.id,
                employee_id: loan.employee_id,
                amount: fromCents(pay),
                date,
                source: 'manual',
                reference,
                notes: v.text(req.body?.notes, { field: 'Notes' }),
                ...stamp(req),
                record_company_id: loan.record_company_id,
                record_client_id: loan.record_client_id,
            },
            { transaction: t }
        );
        loan.outstanding_balance = fromCents(outstanding - pay);
        if (outstanding - pay <= 0) loan.status = 'repaid';
        await loan.save({ transaction: t });
        await audit(req, { entity: 'loan', entity_id: loan.id, employee_id: loan.employee_id, action: 'repayment', summary: `${loan.currency} ${fromCents(pay)}, ref ${reference}` }, t);
    });
    res.json({ message: 'Repayment recorded' });
}));

route.post('/:id/cancel', verifyRoles(Roles.hr_loanRoles), handle(async (req, res) => {
    await withLoan(req, req.params.id, async (loan, t) => {
        if (!['pending', 'approved'].includes(loan.status)) throw new HrError('A disbursed loan cannot be cancelled');
        loan.status = 'cancelled';
        await loan.save({ transaction: t });
        await audit(req, { entity: 'loan', entity_id: loan.id, employee_id: loan.employee_id, action: 'cancel', summary: v.text(req.body?.reason) }, t);
    });
    res.json({ message: 'Application cancelled' });
}));

module.exports = route;
