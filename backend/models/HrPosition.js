const db = require('../database');
const Sequelize = require('sequelize');
const { ownershipColumns, money, enumOf, CURRENCIES } = require('../utils/hr/modelColumns');

const LEVELS = ['entry', 'junior', 'mid', 'senior', 'lead', 'manager', 'director', 'executive'];

const HrPosition = db.define(
    'HrPosition',
    {
        id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true },
        title: { type: Sequelize.STRING, allowNull: false },
        department_id: { type: Sequelize.INTEGER, allowNull: true },
        description: { type: Sequelize.TEXT, allowNull: true },
        responsibilities: { type: Sequelize.TEXT, allowNull: true },
        qualifications: { type: Sequelize.TEXT, allowNull: true },
        level: enumOf(LEVELS, null, true),
        salary_min: money(true),
        salary_max: money(true),
        currency: enumOf(CURRENCIES, 'ETB', true),
        is_active: { type: Sequelize.BOOLEAN, defaultValue: true },
        ...ownershipColumns(),
    },
    {
        indexes: [
            {
                name: 'hr_positions_company_dept_title_unique',
                unique: true,
                fields: ['record_company_id', 'department_id', 'title'],
            },
        ],
    }
);

HrPosition.LEVELS = LEVELS;
module.exports = HrPosition;
