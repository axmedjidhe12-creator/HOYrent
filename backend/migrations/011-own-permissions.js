const {
    ensurePermissionTables,
    upsertPermission,
    ensureRolePermission,
    ensureUserPermission,
} = require('./helpers/permissionSql');

// Permissions that reach only a landlord's own homes and the requests made for them.
// Safe to run again: it only adds what is missing.
const OWN_PERMISSIONS = [
    { id: 65, permission: 'View Own Properties', grouped_under: 'Manage Properties' },
    { id: 66, permission: 'Edit Own Properties', grouped_under: 'Manage Properties' },
    { id: 67, permission: 'View Own Requests', grouped_under: 'Queue Management' },
];

const ownPermissionsMigration = async () => {
    await ensurePermissionTables();

    for (const { id, permission, grouped_under } of OWN_PERMISSIONS) {
        await upsertPermission({ id, permission, category_id: 3, grouped_under });

        // Super Admin (role 1) and user 1
        await ensureRolePermission(1, id, 1);
        await ensureUserPermission(1, id);

        // Landlord (role 3): what landlords could already do with their own homes, now by name.
        await ensureRolePermission(3, id, 0);
    }
};

module.exports = ownPermissionsMigration;
