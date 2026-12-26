const db = require('../database');

// Each phone's app runtime (its app version, such as 1.1.3), so news of an app update goes only
// to the phones that update reaches. Safe to run again; dates are left as they are.
const pushTokenRuntimeMigration = async () => {
    const existing = await db.query(
        `SELECT COLUMN_NAME AS name FROM information_schema.COLUMNS
          WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'PushTokens'`,
        { type: db.QueryTypes.SELECT }
    );
    if (!existing.some((column) => column.name === 'runtime')) {
        await db.query('ALTER TABLE PushTokens ADD COLUMN runtime VARCHAR(20) NULL AFTER language');
    }
};

module.exports = pushTokenRuntimeMigration;
