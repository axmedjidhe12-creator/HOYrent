const db = require('../database');
const User = require('../models/User');
const runMigrations = require('../migrations');
const bcrypt = require('bcrypt');

async function MigrateDefaults() {
    await db.sync({ alter: true })
        .then(async () => {
            const [user] = await User.upsert({
                id: 1,
                first_name: 'Admin',
                last_name: 'User',
                username: 'admin',
                email: 'admin@hooyrent.com',
                phone: '+251-900000000',
                gender: 'Male',
                password: bcrypt.hashSync(process.env.DEFAULT_ADMIN_PASSWORD || 'admin123', 10),
                confirmed: 1,
                active: 1,
            });

            user.added_by = 1;
            user.updated_by = 1;
            await user.save();

            await runMigrations();
            console.log('Migrations ran successfully');
        })
        .catch((err) => {
            console.error('Error syncing the database:', err);
        });
}

module.exports = MigrateDefaults;
