const fs = require('fs');
const path = require('path');
const db = require('../database');
const { ensureKeys, encryptStoredHash, isStoredEncrypted } = require('../utils/passwordCrypto');

// Passwords are stored as RSA-encrypted bcrypt hashes (see utils/passwordCrypto.js).
// The column is made wide enough, and the hashes stored before are encrypted: a hash can be
// encrypted without knowing the password. Safe to run again: encrypted ones are left alone.
const PASSWORD_LENGTH = 1024;

const passwordEncryptionMigration = async () => {
    ensureKeys();

    const [column] = await db.query(
        `SELECT CHARACTER_MAXIMUM_LENGTH AS length FROM information_schema.COLUMNS
          WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'Users' AND COLUMN_NAME = 'password'`,
        { type: db.QueryTypes.SELECT }
    );
    if (column && Number(column.length) < PASSWORD_LENGTH) {
        await db.query(`ALTER TABLE Users MODIFY password VARCHAR(${PASSWORD_LENGTH}) NULL`);
    }

    const users = await db.query("SELECT id, password FROM Users WHERE password IS NOT NULL AND password <> ''", {
        type: db.QueryTypes.SELECT,
    });
    const plain = users.filter((user) => !isStoredEncrypted(user.password));
    if (!plain.length) return;

    // The hashes as they were, in the git-ignored backups folder, in case anything goes wrong.
    const backups = path.join(__dirname, '..', 'storage', 'db-backups');
    fs.mkdirSync(backups, { recursive: true });
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    fs.writeFileSync(path.join(backups, `user-passwords-before-013-${stamp}.json`), JSON.stringify(plain), { flag: 'wx' });

    for (const user of plain) {
        await db.query('UPDATE Users SET password = ? WHERE id = ? AND password = ?', {
            replacements: [encryptStoredHash(user.password), user.id, user.password],
        });
    }
};

module.exports = passwordEncryptionMigration;
