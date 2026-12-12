const db = require('../database');
const Sequelize = require('sequelize');
const { ownershipColumns, money } = require('../utils/hr/modelColumns');

/** An employee's recurring allowance/deduction, valid between effective_from and effective_to. */
const HrEmployeeSalaryComponent = db.define(
    'HrEmployeeSalaryComponent',
    {
        id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true },
        employee_id: { type: Sequelize.INTEGER, allowNull: false },
        component_id: { type: Sequelize.INTEGER, allowNull: false },
        amount: money(true),
        rate: { type: Sequelize.DECIMAL(7, 4), allowNull: true },
        effective_from: { type: Sequelize.DATEONLY, allowNull: false },
        effective_to: { type: Sequelize.DATEONLY, allowNull: true },
        notes: { type: Sequelize.TEXT, allowNull: true },
        ...ownershipColumns(),
    },
    { indexes: [{ name: 'hr_emp_salary_comp_employee_idx', fields: ['employee_id'] }] }
);

module.exports = HrEmployeeSalaryComponent;
