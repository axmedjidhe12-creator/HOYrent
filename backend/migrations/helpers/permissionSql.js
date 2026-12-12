const db = require('../../database');

/**
 * Permission seeding helpers using raw SQL.
 * Avoids relying on Sequelize model attributes for association FKs
 * (role_id, permission_id, user_id, category_id) which are not defined
 * on the models and get dropped when those models are alter-synced alone.
 */

async function tableColumns(tableName) {
    try {
        const [cols] = await db.query(`DESCRIBE \`${tableName}\``);
        return cols.map((c) => c.Field);
    } catch {
        return [];
    }
}

async function ensureColumn(tableName, columnName, definition) {
    const cols = await tableColumns(tableName);
    if (!cols.includes(columnName)) {
        await db.query(
            `ALTER TABLE \`${tableName}\` ADD COLUMN \`${columnName}\` ${definition}`
        );
    }
}

async function ensureUniqueIndex(tableName, indexName, columnsSql) {
    const [rows] = await db.query(
        `SELECT 1 FROM information_schema.statistics
         WHERE table_schema = DATABASE()
           AND table_name = ?
           AND index_name = ?
         LIMIT 1`,
        { replacements: [tableName, indexName] }
    );
    if (!rows.length) {
        await db.query(
            `ALTER TABLE \`${tableName}\` ADD UNIQUE INDEX \`${indexName}\` (${columnsSql})`
        );
    }
}

/**
 * Association FKs on Users are not declared on the model — only via
 * server.js associations. Bare model sync drops them; restore before any
 * User.save() / migration that touches these fields.
 */
async function ensureUserAssociationColumns() {
    await ensureColumn('Users', 'role_id', 'INT NULL');
    await ensureColumn('Users', 'upload_id', 'INT NULL');
    await ensureColumn('Users', 'added_by', 'INT NULL');
    await ensureColumn('Users', 'updated_by', 'INT NULL');
}

async function ensurePermissionTables() {
    await ensureUserAssociationColumns();
    await ensureColumn('Permissions', 'category_id', 'INT NULL');
    await ensureColumn('RolePermissions', 'role_id', 'INT NULL');
    await ensureColumn('RolePermissions', 'permission_id', 'INT NULL');
    await ensureColumn('RolePermissions', 'added_by', 'INT NULL');
    await ensureColumn('UserPermissions', 'user_id', 'INT NULL');
    await ensureColumn('UserPermissions', 'permission_id', 'INT NULL');
    await ensureColumn('UserPermissions', 'added_by', 'INT NULL');

    // Remove broken rows from earlier upserts that wrote only id/system.
    await db.query(
        `DELETE FROM RolePermissions WHERE role_id IS NULL OR permission_id IS NULL`
    );
    await db.query(
        `DELETE FROM UserPermissions WHERE user_id IS NULL OR permission_id IS NULL`
    );

    await ensureUniqueIndex(
        'RolePermissions',
        'RolePermissions_permission_id_role_id_unique',
        '`role_id`, `permission_id`'
    );
    await ensureUniqueIndex(
        'UserPermissions',
        'UserPermissions_permission_id_user_id_unique',
        '`user_id`, `permission_id`'
    );
}

async function upsertPermission({
    id,
    permission,
    system = 1,
    category_id = null,
    grouped_under = '',
}) {
    await db.query(
        `INSERT INTO Permissions (id, permission, system, category_id, grouped_under)
         VALUES (?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           permission = VALUES(permission),
           system = VALUES(system),
           category_id = VALUES(category_id),
           grouped_under = VALUES(grouped_under)`,
        {
            replacements: [id, permission, system, category_id, grouped_under],
        }
    );
}

async function ensureRolePermission(roleId, permissionId, system = 0) {
    const [rows] = await db.query(
        `SELECT id FROM RolePermissions
         WHERE role_id = ? AND permission_id = ?
         LIMIT 1`,
        { replacements: [roleId, permissionId] }
    );
    if (rows.length) {
        await db.query(
            `UPDATE RolePermissions SET system = ?, added_by = 1 WHERE id = ?`,
            { replacements: [system, rows[0].id] }
        );
        return;
    }
    await db.query(
        `INSERT INTO RolePermissions (role_id, permission_id, system, added_by)
         VALUES (?, ?, ?, 1)`,
        { replacements: [roleId, permissionId, system] }
    );
}

async function ensureUserPermission(userId, permissionId) {
    const [rows] = await db.query(
        `SELECT id FROM UserPermissions
         WHERE user_id = ? AND permission_id = ?
         LIMIT 1`,
        { replacements: [userId, permissionId] }
    );
    if (rows.length) return;
    await db.query(
        `INSERT INTO UserPermissions (user_id, permission_id, added_by)
         VALUES (?, ?, 1)`,
        { replacements: [userId, permissionId] }
    );
}

async function removeRolePermission(roleId, permissionId) {
    await db.query(
        `DELETE FROM RolePermissions WHERE role_id = ? AND permission_id = ?`,
        { replacements: [roleId, permissionId] }
    );
}

module.exports = {
    ensureColumn,
    ensureUserAssociationColumns,
    ensurePermissionTables,
    upsertPermission,
    ensureRolePermission,
    ensureUserPermission,
    removeRolePermission,
};
