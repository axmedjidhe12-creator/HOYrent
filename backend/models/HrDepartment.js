const db = require('../database');
const Sequelize = require('sequelize');
const { ownershipColumns } = require('../utils/hr/modelColumns');

const HrDepartment = db.define(
    'HrDepartment',
    {
        id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true },
        name: { type: Sequelize.STRING, allowNull: false },
        code: { type: Sequelize.STRING(30), allowNull: true },
        description: { type: Sequelize.TEXT, allowNull: true },
        head_employee_id: { type: Sequelize.INTEGER, allowNull: true },
        is_active: { type: Sequelize.BOOLEAN, defaultValue: true },
        ...ownershipColumns(),
    },
    {
        indexes: [
            { name: 'hr_departments_company_name_unique', unique: true, fields: ['record_company_id', 'name'] },
        ],
    }
);

module.exports = HrDepartment;
