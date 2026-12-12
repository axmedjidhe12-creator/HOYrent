const User = require('../models/User');
const bcrypt = require('bcrypt');
const {
    ensurePermissionTables,
    ensureRolePermission,
    ensureUserPermission,
} = require('./helpers/permissionSql');

const defaultUsersAndRoles = async () => {
    await ensurePermissionTables();

    const rolePermissions = [];

    for (const { role_id, permissions } of rolePermissions) {
        for (const permission_id of permissions) {
            await ensureRolePermission(role_id, permission_id, 1);
        }
    }

    const users = [];

    await Promise.all(
        users.map(async (user) => {
            const { id, first_name, last_name, username, password, email, phone, gender, role_id } = user;

            await User.upsert({
                id,
                first_name,
                last_name,
                username,
                email,
                phone,
                gender,
                password: bcrypt.hashSync(password, 10),
                confirmed: 1,
                added_by: 1,
                updated_by: 1,
                warehouse_id: user?.warehouse_id || null,
                employee_id: user?.employee_id || null,
            });

            // role_id is association-only on the User model — set via SQL
            const db = require('../database');
            await db.query(`UPDATE Users SET role_id = ? WHERE id = ?`, {
                replacements: [role_id, id],
            });

            const permissions = rolePermissions.find((role) => role.role_id === role_id).permissions;
            await Promise.all(
                permissions.map(async (permission_id) => {
                    await ensureUserPermission(user.id, permission_id);
                })
            );
        })
    );
};

module.exports = defaultUsersAndRoles;
