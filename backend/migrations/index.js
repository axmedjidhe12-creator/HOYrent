const fs = require('fs');
const path = require('path');

const runMigrations = async () => {
    const migrationsDir = __dirname;
    const migrationFiles = fs.readdirSync(migrationsDir)
        .filter(file => file !== 'index.js' && path.extname(file) === '.js')
        .sort();

    for (const file of migrationFiles) {
        const migration = require(path.join(migrationsDir, file));
        await migration();
    }
};

module.exports = runMigrations;
