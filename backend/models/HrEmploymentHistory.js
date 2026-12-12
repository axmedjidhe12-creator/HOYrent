const db = require('../database');
const Sequelize = require('sequelize');
const { ownershipColumns } = require('../utils/hr/modelColumns');

/** change_type: hired, status_change, department_transfer, position_change,
 *  manager_change, salary_change, contract_change, archived, restored */
const HrEmploymentHistory = db.define(
    'HrEmploymentHistory',
    {
        id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true },
        employee_id: { type: Sequelize.INTEGER, allowNull: false },
        change_type: { type: Sequelize.STRING(40), allowNull: false },
        from_value: { type: Sequelize.TEXT, allowNull: true },
        to_value: { type: Sequelize.TEXT, allowNull: true },
        effective_date: { type: Sequelize.DATEONLY, allowNull: true },
        notes: { type: Sequelize.TEXT, allowNull: true },
        ...ownershipColumns(),
    },
    {
        tableName: 'HrEmploymentHistories',
        indexes: [{ name: 'hr_emp_history_employee_idx', fields: ['employee_id'] }],
    }
);

module.exports = HrEmploymentHistory;
