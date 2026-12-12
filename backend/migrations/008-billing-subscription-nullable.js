const db = require('../database');
const SubscriptionBilling = require('../models/SubscriptionBilling');

/**
 * Allow invoices without a subscription until payment is submitted.
 */
const billingSubscriptionNullable = async () => {
    await SubscriptionBilling.sync({ alter: true });

    const queryInterface = db.getQueryInterface();
    const tableName = SubscriptionBilling.tableName || 'SubscriptionBillings';

    try {
        await queryInterface.changeColumn(tableName, 'subscription_id', {
            type: db.Sequelize.INTEGER,
            allowNull: true,
        });
    } catch {
        // Column already nullable or dialect-specific alter handled by sync
    }
};

module.exports = billingSubscriptionNullable;
