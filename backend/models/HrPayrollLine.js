const db = require('../database');
const Sequelize = require('sequelize');
const { ownershipColumns, money, enumOf } = require('../utils/hr/modelColumns');

/** Individual earning or deduction on a payroll item. */
const HrPayrollLine = db.define(
    'HrPayrollLine',
    {
        id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true },
        payroll_item_id: { type: Sequelize.INTEGER, allowNull: false },
        payroll_run_id: { type: Sequelize.INTEGER, allowNull: false },
        employee_id: { type: Sequelize.INTEGER, allowNull: false },
        component_id: { type: Sequelize.INTEGER, allowNull: true },
        loan_id: { type: Sequelize.INTEGER, allowNull: true },
        code: { type: Sequelize.STRING(40), allowNull: false },
        name: { type: Sequelize.STRING, allowNull: false },
        type: enumOf(['earning', 'deduction']),
        category: { type: Sequelize.STRING(30), allowNull: false },
        amount: money(false, 0),
        source: enumOf(['basic', 'structure', 'attendance', 'loan', 'adjustment', 'rule']),
        is_estimate: { type: Sequelize.BOOLEAN, defaultValue: false },
        notes: { type: Sequelize.TEXT, allowNull: true },
        ...ownershipColumns(),
    },
    { indexes: [{ name: 'hr_payroll_line_item_idx', fields: ['payroll_item_id'] }] }
);

module.exports = HrPayrollLine;
