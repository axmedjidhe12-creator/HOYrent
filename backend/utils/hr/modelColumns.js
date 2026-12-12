const Sequelize = require('sequelize');

/** Ownership + authorship columns shared by every HR table. */
const ownershipColumns = () => ({
    record_client_id: { type: Sequelize.INTEGER, allowNull: true },
    record_company_id: { type: Sequelize.INTEGER, allowNull: true },
    added_by: { type: Sequelize.INTEGER, allowNull: true },
    updated_by: { type: Sequelize.INTEGER, allowNull: true },
});

const money = (allowNull = true, defaultValue = null) => ({
    type: Sequelize.DECIMAL(15, 2),
    allowNull,
    ...(defaultValue !== null ? { defaultValue } : {}),
});

const enumOf = (values, defaultValue, allowNull = false) => ({
    type: Sequelize.ENUM(...values),
    allowNull,
    ...(defaultValue !== undefined ? { defaultValue } : {}),
    validate: {
        isIn: {
            args: [values],
            msg: `Value must be one of: ${values.join(', ')}`,
        },
    },
});

const CURRENCIES = ['ETB', 'USD', 'EUR', 'SOS'];

module.exports = { ownershipColumns, money, enumOf, CURRENCIES };
