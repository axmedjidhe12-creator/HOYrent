const db = require('../database');
const Sequelize = require('sequelize');
const { ownershipColumns, money, enumOf, CURRENCIES } = require('../utils/hr/modelColumns');

const PAYROLL_STATUSES = [
    'draft',
    'calculated',
    'under_review',
    'approved',
    'finalized',
    'partially_paid',
    'paid',
    'cancelled',
];
const PERIOD_TYPES = ['monthly', 'weekly', 'biweekly', 'custom'];

const HrPayrollRun = db.define(
    'HrPayrollRun',
    {
        id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true },
        reference: { type: Sequelize.STRING(40), allowNull: false },
        name: { type: Sequelize.STRING, allowNull: false },
        period_type: enumOf(PERIOD_TYPES, 'monthly'),
        start_date: { type: Sequelize.DATEONLY, allowNull: false },
        end_date: { type: Sequelize.DATEONLY, allowNull: false },
        payment_date: { type: Sequelize.DATEONLY, allowNull: true },
        currency: enumOf(CURRENCIES, 'ETB'),
        status: enumOf(PAYROLL_STATUSES, 'draft'),
        employee_count: { type: Sequelize.INTEGER, defaultValue: 0 },
        total_earnings: money(false, 0),
        total_deductions: money(false, 0),
        total_net: money(false, 0),
        total_paid: money(false, 0),
        contains_estimates: { type: Sequelize.BOOLEAN, defaultValue: false },
        notes: { type: Sequelize.TEXT, allowNull: true },
        prepared_by: { type: Sequelize.INTEGER, allowNull: true },
        calculated_at: { type: Sequelize.DATE, allowNull: true },
        reviewed_by: { type: Sequelize.INTEGER, allowNull: true },
        reviewed_at: { type: Sequelize.DATE, allowNull: true },
        approved_by: { type: Sequelize.INTEGER, allowNull: true },
        approved_at: { type: Sequelize.DATE, allowNull: true },
        finalized_by: { type: Sequelize.INTEGER, allowNull: true },
        finalized_at: { type: Sequelize.DATE, allowNull: true },
        cancelled_by: { type: Sequelize.INTEGER, allowNull: true },
        cancelled_at: { type: Sequelize.DATE, allowNull: true },
        cancel_reason: { type: Sequelize.TEXT, allowNull: true },
        ...ownershipColumns(),
    },
    {
        indexes: [
            { name: 'hr_payroll_runs_reference_unique', unique: true, fields: ['record_company_id', 'reference'] },
            { name: 'hr_payroll_runs_period_idx', fields: ['start_date', 'end_date'] },
        ],
    }
);

HrPayrollRun.STATUSES = PAYROLL_STATUSES;
HrPayrollRun.PERIOD_TYPES = PERIOD_TYPES;
HrPayrollRun.EDITABLE = ['draft', 'calculated', 'under_review'];
module.exports = HrPayrollRun;
