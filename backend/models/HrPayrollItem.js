const db = require('../database');
const Sequelize = require('sequelize');
const { ownershipColumns, money, enumOf, CURRENCIES } = require('../utils/hr/modelColumns');

/**
 * One employee's pay for one run. Snapshot fields preserve the values used at
 * calculation time, so later employee or salary edits never rewrite history.
 * After finalisation the item is the employee's payslip.
 */
const HrPayrollItem = db.define(
    'HrPayrollItem',
    {
        id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true },
        payroll_run_id: { type: Sequelize.INTEGER, allowNull: false },
        employee_id: { type: Sequelize.INTEGER, allowNull: false },
        employee_code: { type: Sequelize.STRING(40), allowNull: true },
        employee_name: { type: Sequelize.STRING, allowNull: true },
        department_name: { type: Sequelize.STRING, allowNull: true },
        position_title: { type: Sequelize.STRING, allowNull: true },
        currency: enumOf(CURRENCIES, 'ETB'),
        basic_salary: money(false, 0),
        prorated_basic: money(false, 0),
        total_earnings: money(false, 0),
        total_deductions: money(false, 0),
        net_salary: money(false, 0),
        period_working_days: { type: Sequelize.DECIMAL(6, 2), defaultValue: 0 },
        employed_working_days: { type: Sequelize.DECIMAL(6, 2), defaultValue: 0 },
        unpaid_leave_days: { type: Sequelize.DECIMAL(6, 2), defaultValue: 0 },
        absent_days: { type: Sequelize.DECIMAL(6, 2), defaultValue: 0 },
        payment_method: { type: Sequelize.STRING(30), allowNull: true },
        payment_account: { type: Sequelize.STRING, allowNull: true },
        payment_status: enumOf(['unpaid', 'paid'], 'unpaid'),
        paid_amount: money(false, 0),
        payment_reference: { type: Sequelize.STRING, allowNull: true },
        paid_at: { type: Sequelize.DATE, allowNull: true },
        paid_by: { type: Sequelize.INTEGER, allowNull: true },
        payslip_number: { type: Sequelize.STRING(50), allowNull: true },
        published_at: { type: Sequelize.DATE, allowNull: true },
        notes: { type: Sequelize.TEXT, allowNull: true },
        ...ownershipColumns(),
    },
    {
        indexes: [
            { name: 'hr_payroll_item_run_employee_unique', unique: true, fields: ['payroll_run_id', 'employee_id'] },
            { name: 'hr_payroll_item_employee_idx', fields: ['employee_id'] },
        ],
    }
);

module.exports = HrPayrollItem;
