const db = require('../database');
const Sequelize = require('sequelize');
const { ownershipColumns, money, enumOf } = require('../utils/hr/modelColumns');

/** A repayment can be recorded at most once per loan per payroll run (unique index). */
const HrLoanRepayment = db.define(
    'HrLoanRepayment',
    {
        id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true },
        loan_id: { type: Sequelize.INTEGER, allowNull: false },
        employee_id: { type: Sequelize.INTEGER, allowNull: false },
        payroll_run_id: { type: Sequelize.INTEGER, allowNull: true },
        payroll_item_id: { type: Sequelize.INTEGER, allowNull: true },
        amount: money(false),
        date: { type: Sequelize.DATEONLY, allowNull: false },
        source: enumOf(['payroll', 'manual'], 'payroll'),
        reference: { type: Sequelize.STRING, allowNull: true },
        notes: { type: Sequelize.TEXT, allowNull: true },
        ...ownershipColumns(),
    },
    {
        indexes: [
            { name: 'hr_loan_repayment_run_unique', unique: true, fields: ['loan_id', 'payroll_run_id'] },
        ],
    }
);

module.exports = HrLoanRepayment;
