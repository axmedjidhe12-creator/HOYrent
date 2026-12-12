const db = require('../database');
const Sequelize = require('sequelize');
const { ownershipColumns } = require('../utils/hr/modelColumns');

const HrLeaveType = db.define(
    'HrLeaveType',
    {
        id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true },
        name: { type: Sequelize.STRING, allowNull: false },
        code: { type: Sequelize.STRING(30), allowNull: false },
        description: { type: Sequelize.TEXT, allowNull: true },
        is_paid: { type: Sequelize.BOOLEAN, defaultValue: true },
        annual_entitlement_days: { type: Sequelize.DECIMAL(6, 2), allowNull: false, defaultValue: 0 },
        // 'annual': the whole entitlement up front; 'monthly': one twelfth per month of the leave year.
        accrual_method: { type: Sequelize.STRING(10), allowNull: false, defaultValue: 'annual' },
        tracks_balance: { type: Sequelize.BOOLEAN, defaultValue: true },
        requires_document: { type: Sequelize.BOOLEAN, defaultValue: false },
        allow_carry_forward: { type: Sequelize.BOOLEAN, defaultValue: false },
        max_carry_forward_days: { type: Sequelize.DECIMAL(6, 2), allowNull: true },
        is_active: { type: Sequelize.BOOLEAN, defaultValue: true },
        ...ownershipColumns(),
    },
    { indexes: [{ name: 'hr_leave_types_company_code_unique', unique: true, fields: ['record_company_id', 'code'] }] }
);

module.exports = HrLeaveType;
