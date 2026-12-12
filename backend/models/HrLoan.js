const db = require('../database');
const Sequelize = require('sequelize');
const { ownershipColumns, money, enumOf, CURRENCIES } = require('../utils/hr/modelColumns');

const LOAN_STATUSES = ['pending', 'approved', 'rejected', 'disbursed', 'repaid', 'cancelled'];

const HrLoan = db.define(
    'HrLoan',
    {
        id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true },
        employee_id: { type: Sequelize.INTEGER, allowNull: false },
        type: enumOf(['loan', 'advance'], 'loan'),
        amount: money(false),
        currency: enumOf(CURRENCIES, 'ETB'),
        reason: { type: Sequelize.TEXT, allowNull: true },
        request_date: { type: Sequelize.DATEONLY, allowNull: false },
        repayment_months: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 1 },
        installment_amount: money(false),
        outstanding_balance: money(false, 0),
        repayment_start_date: { type: Sequelize.DATEONLY, allowNull: true },
        status: enumOf(LOAN_STATUSES, 'pending'),
        reviewed_by: { type: Sequelize.INTEGER, allowNull: true },
        reviewed_at: { type: Sequelize.DATE, allowNull: true },
        review_notes: { type: Sequelize.TEXT, allowNull: true },
        disbursed_by: { type: Sequelize.INTEGER, allowNull: true },
        disbursed_at: { type: Sequelize.DATE, allowNull: true },
        disbursement_method: { type: Sequelize.STRING(30), allowNull: true },
        disbursement_reference: { type: Sequelize.STRING, allowNull: true },
        ...ownershipColumns(),
    },
    { indexes: [{ name: 'hr_loans_employee_idx', fields: ['employee_id'] }] }
);

HrLoan.STATUSES = LOAN_STATUSES;
module.exports = HrLoan;
