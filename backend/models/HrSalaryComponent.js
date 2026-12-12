const db = require('../database');
const Sequelize = require('sequelize');
const { ownershipColumns, money, enumOf } = require('../utils/hr/modelColumns');

const CATEGORIES = {
    earning: ['housing', 'transport', 'meal', 'communication', 'overtime', 'bonus', 'commission', 'other_allowance'],
    deduction: ['tax', 'pension', 'loan', 'advance', 'unpaid_leave', 'other_deduction'],
};
// Calculated by the payroll service itself; cannot be assigned to employees manually.
const SYSTEM_CATEGORIES = ['loan', 'advance', 'unpaid_leave'];
const CALCULATIONS = ['fixed', 'percent_of_basic', 'percent_of_gross', 'bracket'];

/**
 * Configurable earning or deduction. Rates are never hard-coded: tax and
 * pension rules are entered by the organisation. `is_estimate` marks rules
 * that have not been confirmed as officially approved statutory rates.
 *
 * brackets (calculation = 'bracket'): JSON [{ "from": 0, "to": 600, "rate": 0 }, ...]
 * applied progressively to the taxable earnings of the period. `to` null = no upper limit.
 * applies_to_all: rule-type components (tax, pension) applied to every employee.
 */
const HrSalaryComponent = db.define(
    'HrSalaryComponent',
    {
        id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true },
        name: { type: Sequelize.STRING, allowNull: false },
        code: { type: Sequelize.STRING(40), allowNull: false },
        type: enumOf(['earning', 'deduction']),
        category: { type: Sequelize.STRING(30), allowNull: false },
        calculation: enumOf(CALCULATIONS, 'fixed'),
        default_amount: money(true),
        rate: { type: Sequelize.DECIMAL(7, 4), allowNull: true },
        brackets: { type: Sequelize.TEXT, allowNull: true },
        applies_to_all: { type: Sequelize.BOOLEAN, defaultValue: false },
        is_taxable: { type: Sequelize.BOOLEAN, defaultValue: true },
        is_estimate: { type: Sequelize.BOOLEAN, defaultValue: false },
        is_system: { type: Sequelize.BOOLEAN, defaultValue: false },
        is_active: { type: Sequelize.BOOLEAN, defaultValue: true },
        sort_order: { type: Sequelize.INTEGER, defaultValue: 0 },
        ...ownershipColumns(),
    },
    { indexes: [{ name: 'hr_salary_comp_company_code_unique', unique: true, fields: ['record_company_id', 'code'] }] }
);

HrSalaryComponent.CATEGORIES = CATEGORIES;
HrSalaryComponent.SYSTEM_CATEGORIES = SYSTEM_CATEGORIES;
HrSalaryComponent.CALCULATIONS = CALCULATIONS;
module.exports = HrSalaryComponent;
