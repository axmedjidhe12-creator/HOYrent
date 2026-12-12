const db = require('../database');
const Sequelize = require('sequelize');
const { ownershipColumns, enumOf, CURRENCIES } = require('../utils/hr/modelColumns');

/** One row per company. */
const HrSetting = db.define(
    'HrSetting',
    {
        id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true },
        default_currency: enumOf(CURRENCIES, 'ETB'),
        leave_year_start_month: { type: Sequelize.INTEGER, defaultValue: 1 },
        deduct_absences: { type: Sequelize.BOOLEAN, defaultValue: true },
        require_payroll_dual_control: { type: Sequelize.BOOLEAN, defaultValue: true },
        employees_can_view_salary: { type: Sequelize.BOOLEAN, defaultValue: true },
        employees_can_check_in: { type: Sequelize.BOOLEAN, defaultValue: true },
        contract_alert_days: { type: Sequelize.INTEGER, defaultValue: 30 },
        max_installment_percent: { type: Sequelize.DECIMAL(5, 2), allowNull: true, defaultValue: 50 },
        payslip_footer: { type: Sequelize.TEXT, allowNull: true },
        ...ownershipColumns(),
    },
    { indexes: [{ name: 'hr_settings_company_unique', unique: true, fields: ['record_company_id'] }] }
);

module.exports = HrSetting;
