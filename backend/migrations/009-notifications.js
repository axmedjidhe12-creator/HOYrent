const db = require('../database');
const Notification = require('../models/Notification');

/**
 * Ensures Notifications has to_user / from_user / link for per-user delivery.
 * Safe to re-run: skips columns that already exist.
 */
const notificationColumns = async () => {
    const queryInterface = db.getQueryInterface();
    const tableName = Notification.tableName || 'Notifications';

    let existing = {};
    try {
        existing = await queryInterface.describeTable(tableName);
    } catch {
        await Notification.sync();
        existing = await queryInterface.describeTable(tableName);
    }

    if (!existing.to_user) {
        await queryInterface.addColumn(tableName, 'to_user', {
            type: db.Sequelize.INTEGER,
            allowNull: true,
            comment: 'Recipient user id',
        });
    }

    if (!existing.from_user) {
        await queryInterface.addColumn(tableName, 'from_user', {
            type: db.Sequelize.INTEGER,
            allowNull: true,
            comment: 'Actor user id',
        });
    }

    if (!existing.link) {
        await queryInterface.addColumn(tableName, 'link', {
            type: db.Sequelize.STRING,
            allowNull: true,
            comment: 'Optional in-app path for the notification',
        });
    }

    if (!existing.type) {
        await queryInterface.addColumn(tableName, 'type', {
            type: db.Sequelize.STRING,
            allowNull: false,
            defaultValue: 'general',
        });
    }
};

module.exports = notificationColumns;
