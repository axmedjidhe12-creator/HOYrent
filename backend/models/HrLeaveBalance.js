const db = require('../database');
const Sequelize = require('sequelize');
const { ownershipColumns } = require('../utils/hr/modelColumns');

const days = () => ({ type: Sequelize.DECIMAL(6, 2), allowNull: false, defaultValue: 0 });

/** remaining = entitled + carried_forward + adjusted - used */
const HrLeaveBalance = db.define(
    'HrLeaveBalance',
    {
        id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true },
        employee_id: { type: Sequelize.INTEGER, allowNull: false },
        leave_type_id: { type: Sequelize.INTEGER, allowNull: false },
        year: { type: Sequelize.INTEGER, allowNull: false },
        entitled: days(),
        carried_forward: days(),
        adjusted: days(),
        used: days(),
        ...ownershipColumns(),
    },
    {
        indexes: [
            { name: 'hr_leave_balance_unique', unique: true, fields: ['employee_id', 'leave_type_id', 'year'] },
        ],
    }
);

module.exports = HrLeaveBalance;
