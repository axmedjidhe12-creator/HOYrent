const db = require('../database');
const Sequelize = require('sequelize');
const { ownershipColumns } = require('../utils/hr/modelColumns');

const HrHoliday = db.define(
    'HrHoliday',
    {
        id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true },
        name: { type: Sequelize.STRING, allowNull: false },
        date: { type: Sequelize.DATEONLY, allowNull: false },
        is_recurring: { type: Sequelize.BOOLEAN, defaultValue: false },
        ...ownershipColumns(),
    },
    { indexes: [{ name: 'hr_holidays_company_date_unique', unique: true, fields: ['record_company_id', 'date'] }] }
);

module.exports = HrHoliday;
