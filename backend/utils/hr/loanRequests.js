// Loan / advance application shared by the HR routes and employee self-service.
const { Op } = require('sequelize');
const db = require('../../database');
const Employee = require('../../models/Employee');
const HrLoan = require('../../models/HrLoan');
const { HR, HrError, stamp } = require('./hrAccess');
const { audit } = require('./hrAudit');
const { getSettings } = require('./hrSettings');
const { basicSalaryAt } = require('./payrollService');
const { notifyPermissionHolders } = require('./hrNotify');
const { parseAmount, toCents, fromCents, percentOf } = require('./money');
const { today } = require('./workCalendar');
const v = require('./validate');

const OPEN_STATUSES = ['pending', 'approved', 'disbursed'];

/** Monthly installments across open loans may not exceed the configured share of basic salary. */
async function assertAffordable(employee, installmentCents, { excludeId, transaction } = {}) {
    const settings = await getSettings(employee.record_company_id, employee.record_client_id, transaction);
    if (settings.max_installment_percent === null) return;
    const { cents: basic, currency } = await basicSalaryAt(employee, today(), transaction);
    if (basic <= 0) throw new HrError('A loan needs a basic salary on the employee record');
    const open = await HrLoan.findAll({
        where: { employee_id: employee.id, status: { [Op.in]: OPEN_STATUSES }, currency, ...(excludeId ? { id: { [Op.ne]: excludeId } } : {}) },
        transaction,
    });
    const committed = open.reduce((s, l) => s + Math.min(toCents(l.installment_amount), toCents(l.status === 'disbursed' ? l.outstanding_balance : l.amount)), 0);
    const limit = percentOf(basic, settings.max_installment_percent);
    if (committed + installmentCents > limit) {
        throw new HrError(
            `Installments would exceed ${Number(settings.max_installment_percent)}% of basic salary (${currency} ${fromCents(limit)} a month, ${fromCents(committed)} already committed)`
        );
    }
}

/** body: type (loan|advance), amount, repayment_months, reason, repayment_start_date */
async function requestLoan(req, employeeId) {
    const body = req.body || {};
    const type = v.oneOf(body.type, ['loan', 'advance'], { field: 'Type' }) || 'loan';
    let amountCents;
    try {
        amountCents = toCents(parseAmount(body.amount, { allowZero: false }));
    } catch (err) {
        throw new HrError(err.message);
    }
    const months = v.int(body.repayment_months, { field: 'Repayment period (months)', min: 1, max: type === 'advance' ? 6 : 60, required: true });
    const reason = v.text(body.reason, { field: 'Reason', required: true });
    const startDate = v.date(body.repayment_start_date, { field: 'Repayment start date' });
    const installment = Math.ceil(amountCents / months);

    const { loan, employee } = await db.transaction(async (t) => {
        const employee = await Employee.findByPk(employeeId, { transaction: t, lock: t.LOCK.UPDATE });
        if (!employee || employee.isRecordArchived || Employee.SEPARATED_STATUSES.includes(employee.status)) {
            throw new HrError('Loans are only available to current employees');
        }
        const duplicate = await HrLoan.findOne({ where: { employee_id: employee.id, type, status: { [Op.in]: ['pending', 'approved'] } }, transaction: t });
        if (duplicate) throw new HrError(`There is already an open ${type} application (#${duplicate.id})`);
        await assertAffordable(employee, installment, { transaction: t });
        const loan = await HrLoan.create(
            {
                employee_id: employee.id,
                type,
                amount: fromCents(amountCents),
                currency: employee.salary_currency || 'ETB',
                reason,
                request_date: today(),
                repayment_months: months,
                installment_amount: fromCents(installment),
                outstanding_balance: '0.00',
                repayment_start_date: startDate,
                ...stamp(req),
                record_company_id: employee.record_company_id,
                record_client_id: employee.record_client_id,
            },
            { transaction: t }
        );
        await audit(req, { entity: 'loan', entity_id: loan.id, employee_id: employee.id, action: 'apply', summary: `${type} ${loan.currency} ${loan.amount} over ${months} month(s)` }, t);
        return { loan, employee };
    });

    await notifyPermissionHolders(req, { permissions: [HR.LOANS], message: `${employee.first_name} ${employee.last_name} applied for a ${type}`, link: '/hr/loans' });
    return loan;
}

module.exports = { requestLoan, assertAffordable, OPEN_STATUSES };
