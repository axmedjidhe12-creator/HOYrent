const db = require('../database');
const Sequelize = require('sequelize');
const { ownershipColumns, money, enumOf, CURRENCIES } = require('../utils/hr/modelColumns');

const HrSalaryHistory = db.define(
    'HrSalaryHistory',
    {
        id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true },
        employee_id: { type: Sequelize.INTEGER, allowNull: false },
        previous_salary: money(true),
        new_salary: money(false),
        currency: enumOf(CURRENCIES, 'ETB'),
        effective_date: { type: Sequelize.DATEONLY, allowNull: false },
        change_type: enumOf(['initial', 'increase', 'decrease', 'adjustment', 'promotion'], 'adjustment'),
        reason: { type: Sequelize.TEXT, allowNull: true },
        ...ownershipColumns(),
    },
    {
        tableName: 'HrSalaryHistories',
        indexes: [{ name: 'hr_salary_history_employee_idx', fields: ['employee_id', 'effective_date'] }],
    }
);

module.exports = HrSalaryHistory;
