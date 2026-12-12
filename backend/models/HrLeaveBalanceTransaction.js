const db = require('../database');
const Sequelize = require('sequelize');
const { ownershipColumns, enumOf } = require('../utils/hr/modelColumns');

const HrLeaveBalanceTransaction = db.define(
    'HrLeaveBalanceTransaction',
    {
        id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true },
        balance_id: { type: Sequelize.INTEGER, allowNull: false },
        employee_id: { type: Sequelize.INTEGER, allowNull: false },
        leave_type_id: { type: Sequelize.INTEGER, allowNull: false },
        year: { type: Sequelize.INTEGER, allowNull: false },
        type: enumOf(['entitlement', 'carry_forward', 'used', 'reversal', 'adjustment']),
        days: { type: Sequelize.DECIMAL(6, 2), allowNull: false },
        reason: { type: Sequelize.TEXT, allowNull: true },
        leave_request_id: { type: Sequelize.INTEGER, allowNull: true },
        ...ownershipColumns(),
    },
    { indexes: [{ name: 'hr_leave_tx_balance_idx', fields: ['balance_id'] }] }
);

module.exports = HrLeaveBalanceTransaction;
