const PermissionCategory = require('../models/PermissionCategory');
const {
    ensurePermissionTables,
    upsertPermission,
    ensureRolePermission,
    ensureUserPermission,
    removeRolePermission,
} = require('./helpers/permissionSql');

const mainPermissions = async () => {
    await ensurePermissionTables();

    await PermissionCategory.upsert({ id: 1, name: 'General Settings', system: 1 });
    await PermissionCategory.upsert({ id: 2, name: 'Main System', system: 1 });
    await PermissionCategory.upsert({ id: 3, name: 'Rental Management', system: 1 });
    await PermissionCategory.upsert({ id: 11, name: 'States', system: 1 });

    await upsertPermission({ id: 1, permission: 'Preferences', category_id: 1, grouped_under: '' });
    await upsertPermission({ id: 2, permission: 'Add Users', category_id: 1, grouped_under: 'Manage Users' });
    await upsertPermission({ id: 3, permission: 'Edit Users', category_id: 1, grouped_under: 'Manage Users' });
    await upsertPermission({ id: 4, permission: 'Delete Users', category_id: 1, grouped_under: 'Manage Users' });
    await upsertPermission({ id: 5, permission: 'View Users', category_id: 1, grouped_under: 'Manage Users' });
    await upsertPermission({ id: 6, permission: 'View Detail', category_id: 1, grouped_under: 'Manage Users' });
    await upsertPermission({ id: 7, permission: 'Add Role', category_id: 1, grouped_under: 'Manage Roles' });
    await upsertPermission({ id: 8, permission: 'Edit Role', category_id: 1, grouped_under: 'Manage Roles' });
    await upsertPermission({ id: 9, permission: 'Delete Role', category_id: 1, grouped_under: 'Manage Roles' });
    await upsertPermission({ id: 10, permission: 'View Role', category_id: 1, grouped_under: 'Manage Roles' });
    await upsertPermission({ id: 11, permission: 'HR Manager', category_id: 2, grouped_under: '' });
    await upsertPermission({ id: 12, permission: 'View Employees', category_id: 2, grouped_under: 'Manage Employees' });
    await upsertPermission({ id: 13, permission: 'Add Employees', category_id: 2, grouped_under: 'Manage Employees' });
    await upsertPermission({ id: 14, permission: 'Edit Employees', category_id: 2, grouped_under: 'Manage Employees' });
    await upsertPermission({ id: 15, permission: 'Delete Employees', category_id: 2, grouped_under: 'Manage Employees' });
    await upsertPermission({ id: 16, permission: 'Manage Companies', category_id: 1, grouped_under: '' });
    await upsertPermission({ id: 17, permission: 'Manage Clients', category_id: 2, grouped_under: '' });

    // Hoyrent rental permissions
    await upsertPermission({ id: 18, permission: 'View Landlords', category_id: 3, grouped_under: 'Manage Landlords' });
    await upsertPermission({ id: 19, permission: 'Add Landlords', category_id: 3, grouped_under: 'Manage Landlords' });
    await upsertPermission({ id: 20, permission: 'Edit Landlords', category_id: 3, grouped_under: 'Manage Landlords' });
    await upsertPermission({ id: 21, permission: 'Edit Landlord Profile', category_id: 3, grouped_under: 'Manage Landlords' });
    await upsertPermission({ id: 22, permission: 'Verify Landlords', category_id: 3, grouped_under: 'Manage Landlords' });
    await upsertPermission({ id: 23, permission: 'View Properties', category_id: 3, grouped_under: 'Manage Properties' });
    await upsertPermission({ id: 24, permission: 'Add Properties', category_id: 3, grouped_under: 'Manage Properties' });
    await upsertPermission({ id: 25, permission: 'Edit Properties', category_id: 3, grouped_under: 'Manage Properties' });
    await upsertPermission({ id: 26, permission: 'Delete Properties', category_id: 3, grouped_under: 'Manage Properties' });
    await upsertPermission({ id: 27, permission: 'Verify Properties', category_id: 3, grouped_under: 'Manage Properties' });
    await upsertPermission({ id: 28, permission: 'View Verified Properties', category_id: 3, grouped_under: 'Tenant Features' });
    await upsertPermission({ id: 29, permission: 'Submit Rental Request', category_id: 3, grouped_under: 'Tenant Features' });
    await upsertPermission({ id: 30, permission: 'View Rental Requests', category_id: 3, grouped_under: 'Tenant Features' });
    await upsertPermission({ id: 31, permission: 'View Queue', category_id: 3, grouped_under: 'Queue Management' });
    await upsertPermission({ id: 32, permission: 'Manage Rental Queue', category_id: 3, grouped_under: 'Queue Management' });
    await upsertPermission({ id: 33, permission: 'View Admin Dashboard', category_id: 3, grouped_under: 'Administration' });
    await upsertPermission({ id: 34, permission: 'Manage Verifications', category_id: 3, grouped_under: 'Administration' });

    // Profile (independent of Preferences / Settings)
    await upsertPermission({ id: 35, permission: 'View Profile', category_id: 1, grouped_under: 'Account' });
    // Dashboard / signed-in baseline
    await upsertPermission({ id: 36, permission: 'Public Access', category_id: 1, grouped_under: '' });

    for (let i = 1; i <= 36; i++) {
        await ensureRolePermission(1, i, 1);
        await ensureUserPermission(1, i);
    }

    // HR Manager also manages users (Add/Edit/View Users, View Detail) —
    // limited to roles below HR Manager by utils/roleHierarchy.js.
    const hrManagerPermissions = [1, 2, 3, 5, 6, 11, 12, 13, 14, 15, 16, 35, 36];
    for (const permissionId of hrManagerPermissions) {
        await ensureRolePermission(2, permissionId, 1);
    }

    // Landlords: rental tools + profile/dashboard — not Preferences (Settings)
    const landlordPermissions = [21, 23, 24, 25, 26, 30, 31, 35, 36];
    for (const permissionId of landlordPermissions) {
        await ensureRolePermission(3, permissionId, 0);
    }

    // Tenants: browse/request + profile/dashboard — not Preferences
    const tenantPermissions = [28, 29, 30, 31, 35, 36];
    for (const permissionId of tenantPermissions) {
        await ensureRolePermission(4, permissionId, 0);
    }

    const inspectorPermissions = [1, 5, 18, 22, 23, 27, 30, 31, 32, 33, 34, 35, 36];
    for (const permissionId of inspectorPermissions) {
        await ensureRolePermission(5, permissionId, 0);
    }

    // In case older seeds still have Preferences on landlord/tenant
    await removeRolePermission(3, 1);
    await removeRolePermission(4, 1);
};

module.exports = mainPermissions;
