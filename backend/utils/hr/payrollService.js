const { Op } = require('sequelize');
const db = require('../../database');
const Employee = require('../../models/Employee');
const HrDepartment = require('../../models/HrDepartment');
const HrPosition = require('../../models/HrPosition');
const HrPayrollRun = require('../../models/HrPayrollRun');
const HrPayrollItem = require('../../models/HrPayrollItem');
const HrPayrollLine = require('../../models/HrPayrollLine');
const HrSalaryComponent = require('../../models/HrSalaryComponent');
const HrEmployeeSalaryComponent = require('../../models/HrEmployeeSalaryComponent');
const HrSalaryHistory = require('../../models/HrSalaryHistory');
const HrLeaveRequest = require('../../models/HrLeaveRequest');
const HrLeaveType = require('../../models/HrLeaveType');
const HrAttendance = require('../../models/HrAttendance');
const HrLoan = require('../../models/HrLoan');
const HrLoanRepayment = require('../../models/HrLoanRepayment');
const { HrError } = require('./hrAccess');
const { getSettings } = require('./hrSettings');
const { toCents, fromCents, percentOf, prorate, bracketAmount } = require('./money');
const { scheduleFor, holidaySet, parseWorkDays, workingDates, toDateStr } = require('./workCalendar');

const SEPARATED = Employee.SEPARATED_STATUSES;
const LIVE_RUN_STATUSES = HrPayrollRun.STATUSES.filter((s) => s !== 'cancelled');

const fullName = (e) => [e.first_name, e.middle_name, e.last_name].filter(Boolean).join(' ');
const maskAccount = (v) => (v ? `••••${String(v).slice(-4)}` : null);
const parseBrackets = (c) => {
    try {
        return JSON.parse(c.brackets || '[]');
    } catch {
        return [];
    }
};

/** Monthly basic salary in force at a date: latest salary history entry, else the employee record. */
async function basicSalaryAt(employee, dateStr, transaction) {
    const entry = await HrSalaryHistory.findOne({
        where: { employee_id: employee.id, effective_date: { [Op.lte]: dateStr } },
        order: [['effective_date', 'DESC'], ['id', 'DESC']],
        transaction,
    });
    if (entry) return { cents: toCents(entry.new_salary), currency: entry.currency };
    // A future-dated first salary means no salary yet for this period.
    const future = await HrSalaryHistory.count({ where: { employee_id: employee.id }, transaction });
    if (future > 0) return { cents: 0, currency: employee.salary_currency };
    return { cents: toCents(employee.basic_salary), currency: employee.salary_currency };
}

/** Employees eligible for a run (employed during the period, not archived). */
async function eligibleEmployees(run, { employeeIds = null, transaction } = {}) {
    const where = {
        record_company_id: run.record_company_id,
        isRecordArchived: false,
        [Op.and]: [
            { [Op.or]: [{ join_date: null }, { join_date: { [Op.lte]: run.end_date } }] },
            {
                [Op.or]: [
                    { status: { [Op.notIn]: SEPARATED } },
                    { separation_date: { [Op.gte]: run.start_date } },
                ],
            },
        ],
    };
    if (Array.isArray(employeeIds) && employeeIds.length) where.id = { [Op.in]: employeeIds.map(Number) };
    return Employee.findAll({ where, order: [['code', 'ASC']], transaction });
}

/** Employees already in another live run whose period overlaps this one. */
async function employeesInOverlappingRuns(run, employeeIds, transaction) {
    if (!employeeIds.length) return new Map();
    const [rows] = await db.query(
        `SELECT i.employee_id, r.reference
         FROM HrPayrollItems i JOIN HrPayrollRuns r ON r.id = i.payroll_run_id
         WHERE r.id <> :runId AND r.status IN (:statuses)
           AND r.record_company_id <=> :companyId
           AND r.start_date <= :end AND r.end_date >= :start
           AND i.employee_id IN (:ids)`,
        {
            replacements: {
                runId: run.id || 0,
                statuses: LIVE_RUN_STATUSES,
                companyId: run.record_company_id,
                start: run.start_date,
                end: run.end_date,
                ids: employeeIds,
            },
            transaction,
        }
    );
    return new Map(rows.map((r) => [r.employee_id, r.reference]));
}

/**
 * Add eligible employees to a run. Employees with a different salary
 * currency, or already paid in an overlapping run, are skipped with a reason.
 */
async function addEmployeesToRun(run, { employeeIds = null, transaction, userId }) {
    const employees = await eligibleEmployees(run, { employeeIds, transaction });
    const existing = new Set(
        (await HrPayrollItem.findAll({ where: { payroll_run_id: run.id }, attributes: ['employee_id'], transaction })).map(
            (i) => i.employee_id
        )
    );
    const overlapping = await employeesInOverlappingRuns(run, employees.map((e) => e.id), transaction);
    const added = [];
    const skipped = [];
    for (const e of employees) {
        if (existing.has(e.id)) continue;
        if (overlapping.has(e.id)) {
            skipped.push({ employee_id: e.id, name: fullName(e), reason: `Already in payroll ${overlapping.get(e.id)} for an overlapping period` });
            continue;
        }
        const { cents, currency } = await basicSalaryAt(e, run.end_date, transaction);
        if (cents <= 0) {
            skipped.push({ employee_id: e.id, name: fullName(e), reason: 'No basic salary set' });
            continue;
        }
        if ((currency || 'ETB') !== run.currency) {
            skipped.push({ employee_id: e.id, name: fullName(e), reason: `Salary currency is ${currency}, payroll is ${run.currency}` });
            continue;
        }
        await HrPayrollItem.create(
            {
                payroll_run_id: run.id,
                employee_id: e.id,
                employee_code: e.code,
                employee_name: fullName(e),
                currency: run.currency,
                record_client_id: run.record_client_id,
                record_company_id: run.record_company_id,
                added_by: userId,
            },
            { transaction }
        );
        added.push(e.id);
    }
    if (Array.isArray(employeeIds)) {
        const found = new Set(employees.map((e) => e.id));
        employeeIds.map(Number).filter((id) => !found.has(id)).forEach((id) =>
            skipped.push({ employee_id: id, reason: 'Not eligible for this period (archived, separated or not yet hired)' })
        );
    }
    return { added, skipped };
}

function componentAmount(component, assignment, { proratedBasic, gross, taxable, factor }) {
    const amountSrc = assignment?.amount ?? component.default_amount;
    const rate = assignment?.rate ?? component.rate;
    switch (component.calculation) {
        case 'fixed':
            return factor(toCents(amountSrc));
        case 'percent_of_basic':
            return percentOf(proratedBasic, rate);
        case 'percent_of_gross':
            return percentOf(gross, rate);
        case 'bracket':
            return bracketAmount(taxable, parseBrackets(component));
        default:
            return 0;
    }
}

/** Recalculate one payroll item from current HR data (manual adjustments are kept). */
async function calculateItem(run, item, ctx) {
    const { transaction, settings, components } = ctx;
    const employee = await Employee.findByPk(item.employee_id, { transaction });
    if (!employee) throw new HrError(`Employee #${item.employee_id} no longer exists`);

    const schedule = await scheduleFor(employee, transaction);
    const workDays = parseWorkDays(schedule);
    const holidays = await holidaySet(run.record_company_id, run.start_date, run.end_date, transaction);
    const periodDates = workingDates(run.start_date, run.end_date, workDays, holidays);

    const joinDate = employee.join_date ? toDateStr(employee.join_date) : null;
    const sepDate = employee.separation_date ? toDateStr(employee.separation_date) : null;
    const from = joinDate && joinDate > run.start_date ? joinDate : run.start_date;
    const to = sepDate && sepDate < run.end_date ? sepDate : run.end_date;
    const employedDates = periodDates.filter((d) => d >= from && d <= to);

    const P = periodDates.length;
    const E = employedDates.length;

    // Monthly salary → period base. Non-monthly periods are paid by the share of
    // the month's working days that fall inside the period.
    const { cents: monthlyBasic } = await basicSalaryAt(employee, run.end_date, transaction);
    let periodFactor = (c) => c;
    if (run.period_type !== 'monthly') {
        const monthStart = `${run.start_date.slice(0, 7)}-01`;
        const monthEndDate = new Date(Date.UTC(Number(run.start_date.slice(0, 4)), Number(run.start_date.slice(5, 7)), 0));
        const monthEnd = monthEndDate.toISOString().slice(0, 10);
        const monthHolidays = await holidaySet(run.record_company_id, monthStart, monthEnd, transaction);
        const M = workingDates(monthStart, monthEnd, workDays, monthHolidays).length;
        periodFactor = (c) => prorate(c, P, M);
    }
    const factor = (c) => prorate(periodFactor(c), E, P); // period share × employment share
    const periodBasic = periodFactor(monthlyBasic);
    const proratedBasic = prorate(periodBasic, E, P);

    // Unpaid leave and unexcused absence — each day counted once.
    const leaves = await HrLeaveRequest.findAll({
        where: {
            employee_id: employee.id,
            status: 'approved',
            start_date: { [Op.lte]: to },
            end_date: { [Op.gte]: from },
        },
        include: [{ model: HrLeaveType, as: 'LeaveType', attributes: ['is_paid'] }],
        transaction,
    });
    const attendance = await HrAttendance.findAll({
        where: { employee_id: employee.id, date: { [Op.between]: [from, to] } },
        transaction,
    });
    const attByDate = new Map(attendance.map((a) => [toDateStr(a.date), a]));
    let unpaidDays = 0;
    let absentDays = 0;
    for (const d of employedDates) {
        const leave = leaves.find((l) => toDateStr(l.start_date) <= d && toDateStr(l.end_date) >= d);
        if (leave) {
            if (leave.LeaveType && !leave.LeaveType.is_paid) unpaidDays += 1;
            continue; // approved leave wins over any absence mark
        }
        const a = attByDate.get(d);
        if (!a || !settings.deduct_absences) continue;
        if (a.status === 'absent') absentDays += 1;
        else if (a.status === 'half_day') absentDays += 0.5;
    }

    const lines = [];
    const push = (line) => lines.push({ is_estimate: false, ...line });
    push({ code: 'BASIC', name: 'Basic salary', type: 'earning', category: 'basic', amount: proratedBasic, source: 'basic' });

    const assignments = await HrEmployeeSalaryComponent.findAll({
        where: {
            employee_id: employee.id,
            effective_from: { [Op.lte]: run.end_date },
            [Op.or]: [{ effective_to: null }, { effective_to: { [Op.gte]: run.start_date } }],
        },
        transaction,
    });
    const byId = new Map(components.map((c) => [c.id, c]));
    const adjustments = await HrPayrollLine.findAll({ where: { payroll_item_id: item.id, source: 'adjustment' }, transaction });

    // 1) Earnings from the employee's structure, plus organisation-wide earning rules
    let taxable = proratedBasic;
    const earningSources = [
        ...assignments.map((a) => [byId.get(a.component_id), a]),
        ...components
            .filter((c) => c.applies_to_all && c.type === 'earning' && !assignments.some((a) => a.component_id === c.id))
            .map((c) => [c, null]),
    ];
    for (const [c, a] of earningSources) {
        if (!c || c.type !== 'earning' || !c.is_active) continue;
        const amount = componentAmount(c, a, { proratedBasic, gross: 0, taxable: 0, factor });
        if (amount <= 0) continue;
        push({ code: c.code, name: c.name, type: 'earning', category: c.category, amount, source: 'structure', component_id: c.id, is_estimate: c.is_estimate });
        if (c.is_taxable) taxable += amount;
    }
    adjustments.filter((l) => l.type === 'earning').forEach((l) => {
        taxable += toCents(l.amount);
    });
    const gross = lines.filter((l) => l.type === 'earning').reduce((s, l) => s + l.amount, 0) +
        adjustments.filter((l) => l.type === 'earning').reduce((s, l) => s + toCents(l.amount), 0);

    // 2) Unpaid leave / absence deduction (daily rate of the period base)
    const unpaidUnits = unpaidDays + absentDays;
    if (unpaidUnits > 0 && P > 0) {
        const amount = Math.min(proratedBasic, prorate(periodBasic, unpaidUnits * 100, P * 100));
        if (amount > 0) {
            push({
                code: 'UNPAID',
                name: `Unpaid leave / absence (${unpaidUnits} day${unpaidUnits === 1 ? '' : 's'})`,
                type: 'deduction',
                category: 'unpaid_leave',
                amount,
                source: 'attendance',
            });
            taxable = Math.max(0, taxable - amount);
        }
    }

    // 3) Deductions from structure, then organisation-wide rules (tax, pension…)
    const ruleCtx = { proratedBasic, gross, taxable, factor };
    for (const a of assignments) {
        const c = byId.get(a.component_id);
        if (!c || c.type !== 'deduction' || !c.is_active) continue;
        const amount = componentAmount(c, a, ruleCtx);
        if (amount > 0) push({ code: c.code, name: c.name, type: 'deduction', category: c.category, amount, source: 'structure', component_id: c.id, is_estimate: c.is_estimate });
    }
    for (const c of components.filter(
        (x) =>
            x.applies_to_all &&
            x.is_active &&
            x.type === 'deduction' &&
            !HrSalaryComponent.SYSTEM_CATEGORIES.includes(x.category) &&
            !assignments.some((a) => a.component_id === x.id)
    )) {
        const amount = componentAmount(c, null, ruleCtx);
        if (amount > 0) push({ code: c.code, name: c.name, type: c.type, category: c.category, amount, source: 'rule', component_id: c.id, is_estimate: c.is_estimate });
    }

    // 4) Loan / advance installments, limited so net pay never goes negative
    const loans = await HrLoan.findAll({
        where: {
            employee_id: employee.id,
            status: 'disbursed',
            outstanding_balance: { [Op.gt]: 0 },
            [Op.or]: [{ repayment_start_date: null }, { repayment_start_date: { [Op.lte]: run.end_date } }],
        },
        order: [['disbursed_at', 'ASC']],
        transaction,
    });
    const earningsTotal = gross;
    const deductionsSoFar = () =>
        lines.filter((l) => l.type === 'deduction').reduce((s, l) => s + l.amount, 0) +
        adjustments.filter((l) => l.type === 'deduction').reduce((s, l) => s + toCents(l.amount), 0);
    for (const loan of loans) {
        const room = earningsTotal - deductionsSoFar();
        const due = Math.min(toCents(loan.installment_amount), toCents(loan.outstanding_balance), Math.max(0, room));
        if (due <= 0) continue;
        push({
            code: loan.type === 'advance' ? 'ADVANCE' : 'LOAN',
            name: `${loan.type === 'advance' ? 'Salary advance' : 'Loan'} repayment #${loan.id}`,
            type: 'deduction',
            category: loan.type,
            amount: due,
            source: 'loan',
            loan_id: loan.id,
        });
    }

    // Persist lines (replace calculated ones, keep manual adjustments)
    await HrPayrollLine.destroy({ where: { payroll_item_id: item.id, source: { [Op.ne]: 'adjustment' } }, transaction });
    await HrPayrollLine.bulkCreate(
        lines.map((l) => ({
            ...l,
            amount: fromCents(l.amount),
            payroll_item_id: item.id,
            payroll_run_id: run.id,
            employee_id: employee.id,
            record_client_id: run.record_client_id,
            record_company_id: run.record_company_id,
            added_by: ctx.userId,
        })),
        { transaction }
    );

    const totalEarnings = gross;
    const totalDeductions = deductionsSoFar();
    const [department, position] = await Promise.all([
        employee.department_id ? HrDepartment.findByPk(employee.department_id, { transaction }) : null,
        employee.position_id ? HrPosition.findByPk(employee.position_id, { transaction }) : null,
    ]);

    await item.update(
        {
            employee_code: employee.code,
            employee_name: fullName(employee),
            department_name: department?.name ?? null,
            position_title: position?.title ?? null,
            basic_salary: fromCents(monthlyBasic),
            prorated_basic: fromCents(proratedBasic),
            total_earnings: fromCents(totalEarnings),
            total_deductions: fromCents(totalDeductions),
            net_salary: fromCents(totalEarnings - totalDeductions),
            period_working_days: P,
            employed_working_days: E,
            unpaid_leave_days: unpaidDays,
            absent_days: absentDays,
            payment_method: employee.payment_method,
            payment_account: maskAccount(employee.payment_method === 'mobile_money' ? employee.wallet_number : employee.account_number),
            notes: totalEarnings - totalDeductions < 0 ? 'Deductions exceed earnings — review before approval' : null,
            updated_by: ctx.userId,
        },
        { transaction }
    );
    return { hasEstimate: lines.some((l) => l.is_estimate) };
}

async function refreshRunTotals(run, transaction) {
    const items = await HrPayrollItem.findAll({ where: { payroll_run_id: run.id }, transaction });
    const sum = (f) => items.reduce((s, i) => s + toCents(i[f]), 0);
    run.employee_count = items.length;
    run.total_earnings = fromCents(sum('total_earnings'));
    run.total_deductions = fromCents(sum('total_deductions'));
    run.total_net = fromCents(sum('net_salary'));
    run.total_paid = fromCents(sum('paid_amount'));
    return run;
}

/** Calculate every item of a run. Caller supplies the transaction. */
async function calculateRun(run, { transaction, userId }) {
    if (!HrPayrollRun.EDITABLE.includes(run.status)) {
        throw new HrError(`A ${run.status.replace('_', ' ')} payroll cannot be recalculated`);
    }
    const settings = await getSettings(run.record_company_id, run.record_client_id, transaction);
    const components = await HrSalaryComponent.findAll({ where: { record_company_id: run.record_company_id }, transaction });
    const items = await HrPayrollItem.findAll({ where: { payroll_run_id: run.id }, transaction });
    if (!items.length) throw new HrError('This payroll has no employees. Add employees before calculating.');

    // Re-check duplicates at calculation time (another run may have been created since).
    const overlapping = await employeesInOverlappingRuns(run, items.map((i) => i.employee_id), transaction);
    if (overlapping.size) {
        const [id, ref] = [...overlapping.entries()][0];
        throw new HrError(`Employee #${id} is already in payroll ${ref} for an overlapping period. Remove them first.`);
    }

    let hasEstimate = false;
    for (const item of items) {
        const r = await calculateItem(run, item, { transaction, settings, components, userId });
        hasEstimate = hasEstimate || r.hasEstimate;
    }
    await refreshRunTotals(run, transaction);
    run.contains_estimates = hasEstimate;
    run.status = 'calculated';
    run.calculated_at = new Date();
    run.prepared_by = userId;
    run.reviewed_by = null;
    run.reviewed_at = null;
    await run.save({ transaction });
    return run;
}

/** Finalise: apply loan repayments once, number payslips. Caller supplies the transaction. */
async function finalizeRun(run, { transaction, userId }) {
    if (run.status !== 'approved') throw new HrError('Only an approved payroll can be finalised');
    const items = await HrPayrollItem.findAll({ where: { payroll_run_id: run.id }, transaction });
    const loanLines = await HrPayrollLine.findAll({
        where: { payroll_run_id: run.id, source: 'loan', loan_id: { [Op.ne]: null } },
        transaction,
    });
    for (const line of loanLines) {
        const loan = await HrLoan.findByPk(line.loan_id, { transaction, lock: transaction.LOCK.UPDATE });
        if (!loan || loan.status !== 'disbursed') continue;
        const amount = Math.min(toCents(line.amount), toCents(loan.outstanding_balance));
        if (amount <= 0) continue;
        await HrLoanRepayment.create(
            {
                loan_id: loan.id,
                employee_id: loan.employee_id,
                payroll_run_id: run.id,
                payroll_item_id: line.payroll_item_id,
                amount: fromCents(amount),
                date: run.payment_date || run.end_date,
                source: 'payroll',
                reference: run.reference,
                record_client_id: run.record_client_id,
                record_company_id: run.record_company_id,
                added_by: userId,
            },
            { transaction }
        );
        const outstanding = toCents(loan.outstanding_balance) - amount;
        loan.outstanding_balance = fromCents(outstanding);
        if (outstanding <= 0) loan.status = 'repaid';
        loan.updated_by = userId;
        await loan.save({ transaction });
    }
    const now = new Date();
    for (const item of items) {
        item.payslip_number = `PS-${run.reference}-${item.employee_code || item.employee_id}`;
        item.published_at = now;
        await item.save({ transaction });
    }
    run.status = 'finalized';
    run.finalized_by = userId;
    run.finalized_at = now;
    await run.save({ transaction });
    return run;
}

async function nextRunReference(companyId, startDate, transaction) {
    const base = `PR-${startDate.slice(0, 7).replace('-', '')}`;
    const count = await HrPayrollRun.count({
        where: { record_company_id: companyId ?? null, reference: { [Op.like]: `${base}%` } },
        transaction,
    });
    return `${base}-${String(count + 1).padStart(2, '0')}`;
}

module.exports = {
    LIVE_RUN_STATUSES,
    fullName,
    basicSalaryAt,
    addEmployeesToRun,
    calculateRun,
    finalizeRun,
    refreshRunTotals,
    nextRunReference,
};
