const db = require('../database');

// Refresh tokens are stored as SHA-256 fingerprints and replaced at each use (utils/refreshTokens.js).
// Adds the columns for the replaced token, and turns the tokens stored before into fingerprints,
// so everyone stays signed in. Safe to run again: a fingerprint has no dots, a token always has.
const COLUMNS = {
    previous_refresh_token: "VARCHAR(64) NULL DEFAULT ''",
    refresh_rotated_at: 'DATETIME NULL',
};

const refreshTokenHashesMigration = async () => {
    const existing = await db.query(
        `SELECT COLUMN_NAME AS name FROM information_schema.COLUMNS
          WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'Users'`,
        { type: db.QueryTypes.SELECT }
    );
    const have = new Set(existing.map((column) => column.name));
    for (const [name, definition] of Object.entries(COLUMNS)) {
        if (!have.has(name)) await db.query(`ALTER TABLE Users ADD COLUMN ${name} ${definition}`);
    }

    // SHA2 gives the same lowercase hex as Node's sha256. Only this column changes: dates are left as they are.
    await db.query("UPDATE Users SET refresh_token = SHA2(refresh_token, 256), updatedAt = updatedAt WHERE refresh_token LIKE '%.%'");
};

module.exports = refreshTokenHashesMigration;
