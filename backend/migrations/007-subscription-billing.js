const db = require('../database');
const SubscriptionPlan = require('../models/SubscriptionPlan');
const SubscriptionBilling = require('../models/SubscriptionBilling');

/**
 * Adds plan description column + SubscriptionBillings table for SaaS-style checkout.
 */
const subscriptionBillingMigration = async () => {
    await SubscriptionPlan.sync({ alter: true });
    await SubscriptionBilling.sync();

    const queryInterface = db.getQueryInterface();
    const tableName = SubscriptionPlan.tableName || 'SubscriptionPlans';
    let existing = {};
    try {
        existing = await queryInterface.describeTable(tableName);
    } catch {
        existing = {};
    }

    if (!existing.description) {
        await queryInterface.addColumn(tableName, 'description', {
            type: db.Sequelize.TEXT,
            allowNull: true,
        });
    }
};

module.exports = subscriptionBillingMigration;
