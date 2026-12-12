const {
    ensurePermissionTables,
    upsertPermission,
    ensureRolePermission,
    ensureUserPermission,
} = require('./helpers/permissionSql');

const statePermissions = async () => {
    await ensurePermissionTables();

    // Reserved for future state-level permissions (ids 300+)
    const statePermissionIds = [];

    for (const permissionId of statePermissionIds) {
        await upsertPermission({
            id: permissionId,
            permission: `State Permission ${permissionId}`,
            category_id: 11,
            grouped_under: '',
        });
        await ensureRolePermission(1, permissionId, 1);
        await ensureUserPermission(1, permissionId);
    }
};

module.exports = statePermissions;
