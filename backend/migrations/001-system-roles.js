const Role = require('../models/Role');
const User = require('../models/User');
const Device = require('../models/Device');
const Client = require('../models/Client');
const Company = require('../models/Company');
const bcrypt = require('bcrypt');
const db = require('../database');
const { ensureUserAssociationColumns } = require('./helpers/permissionSql');

const systemRoles = async () => {
    // Association FKs (role_id, upload_id, added_by, updated_by) are not on
    // the User model — restore them before any User.save() while associations
    // are loaded, or Sequelize will UPDATE missing columns.
    await ensureUserAssociationColumns();

    let user = await User.findOne({ where: { id: 1 } });
    if (!user) {
        user = await User.create({
            id: 1,
            first_name: 'Admin',
            last_name: 'User',
            username: 'admin',
            email: 'admin@hoyrent.com',
            phone: '+251-900000000',
            gender: 'Male',
            password: bcrypt.hashSync(process.env.DEFAULT_ADMIN_PASSWORD || 'admin123', 10),
            confirmed: 1,
            active: 1,
        });
    }

    await Client.upsert({
        id: 1,
        full_name: 'Hoyrent Platform',
        email: 'admin@hoyrent.com',
        phone: '+251-900000000',
        address: 'Addis Ababa, Ethiopia',
        licenses: 1000000,
        about_client: 'Default platform client',
        added_by: 1,
        updated_by: 1,
    });

    await Company.upsert({
        id: 1,
        name: 'Hoyrent',
        email: 'admin@hoyrent.com',
        phone: '+251-900000000',
        website: 'hoyrent.com',
        primary_color: '#6366f1',
        default_tax_rate: 15,
        added_by: 1,
        updated_by: 1,
        record_client_id: 1,
        is_system_record: true,
    });

    // Raw SQL — avoid User.save() writing association attrs to a half-synced table
    await db.query(
        `UPDATE Users
         SET record_client_id = 1,
             record_company_id = 1,
             added_by = 1,
             updated_by = 1,
             role_id = 1
         WHERE id = 1`
    );

    await Role.upsert({ id: 1, role: 'Super Admin', plural: 'Super Admins', system: 1, added_by: 1, color: '#6366f1', updated_by: 1, record_client_id: null });
    await Role.upsert({ id: 2, role: 'HR Manager', plural: 'HR Managers', system: 1, added_by: 1, color: '#4f46e5', updated_by: 1, parent: 1, record_client_id: null });
    await Role.upsert({ id: 3, role: 'Landlord', plural: 'Landlords', system: 1, added_by: 1, color: '#0f766e', updated_by: 1, parent: 2, record_client_id: null });
    await Role.upsert({ id: 4, role: 'Tenant', plural: 'Tenants', system: 1, added_by: 1, color: '#0369a1', updated_by: 1, parent: 2, record_client_id: null });
    await Role.upsert({ id: 5, role: 'Inspector', plural: 'Inspectors', system: 1, added_by: 1, color: '#b45309', updated_by: 1, parent: 2, record_client_id: null });

    // `parent` is defined by the Role.hasMany(Role) association in server.js, not on the
    // model itself, so upsert() above drops it when migrations run standalone. Set it directly.
    // Hierarchy: Super Admin (1) > HR Manager (2) > Landlord (3), Tenant (4), Inspector (5).
    await db.query('UPDATE Roles SET parent = NULL WHERE id = 1');
    await db.query('UPDATE Roles SET parent = 1 WHERE id = 2');
    await db.query('UPDATE Roles SET parent = 2 WHERE id IN (3, 4, 5)');

    await Device.upsert({
        id: 1,
        device: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:109.0) Gecko/20100101 Firefox/110.0',
        user_id: 1,
    });
};

module.exports = systemRoles;
