// Periodic HR jobs: contract expiry alerts and salary changes that become effective.
const { Op } = require('sequelize');
const Employee = require('../../models/Employee');
const HrSalaryHistory = require('../../models/HrSalaryHistory');
const { HR } = require('./hrAccess');
const { getSettings } = require('./hrSettings');
const { notifyPermissionHolders } = require('./hrNotify');
const { basicSalaryAt } = require('./payrollService');
const { toCents, fromCents } = require('./money');
const { today, addDays } = require('./workCalendar');

const INTERVAL_MS = 6 * 60 * 60 * 1000;
let timer = null;

/** Notify HR once per contract end date. */
async function alertExpiringContracts() {
    const employees = await Employee.findAll({
        where: {
            isRecordArchived: false,
            status: { [Op.notIn]: Employee.SEPARATED_STATUSES },
            contract_end_date: { [Op.between]: [today(), addDays(today(), 365)] },
        },
    });
    for (const e of employees) {
        const settings = await getSettings(e.record_company_id, e.record_client_id);
        if (e.contract_end_date > addDays(today(), settings.contract_alert_days)) continue;
        if (e.contract_alert_sent_for === e.contract_end_date) continue;
        await e.update({ contract_alert_sent_for: e.contract_end_date });
        await notifyPermissionHolders(
            { tenant: { companyId: e.record_company_id } },
            { permissions: [HR.EMP_EDIT], message: `Contract of ${e.first_name} ${e.last_name} (${e.code}) ends on ${e.contract_end_date}`, link: `/hr/employees/${e.id}` }
        );
    }
}

/** Future-dated salary changes are copied to the employee record on their effective date. */
async function applyDueSalaryChanges() {
    const due = await HrSalaryHistory.findAll({
        where: { effective_date: { [Op.between]: [addDays(today(), -45), today()] } },
        attributes: ['employee_id'],
        group: ['employee_id'],
    });
    for (const { employee_id } of due) {
        const employee = await Employee.findByPk(employee_id);
        if (!employee) continue;
        const { cents, currency } = await basicSalaryAt(employee, today());
        if (cents && (cents !== toCents(employee.basic_salary) || currency !== employee.salary_currency)) {
            await employee.update({ basic_salary: fromCents(cents), salary_currency: currency });
        }
    }
}

async function runJobs() {
    try {
        await applyDueSalaryChanges();
        await alertExpiringContracts();
    } catch (err) {
        console.error('[HR scheduler]', err?.message || err);
    }
}

function start() {
    if (timer || process.env.NODE_ENV === 'test') return;
    timer = setInterval(runJobs, INTERVAL_MS);
    timer.unref?.();
    // Give the database connection a moment on boot.
    setTimeout(runJobs, 30 * 1000).unref?.();
}

module.exports = { start, runJobs };
