const { Op } = require('sequelize');
const db = require('../database');
const Role = require('../models/Role');
const Permission = require('../models/Permission');
const { parsePermissionIds } = require('./permissionHelpers');

/**
 * Who may change whom in user management.
 *
 * Nobody can give, or reach through someone else's account, more than they have themselves:
 * an account is only changed by someone who holds every permission it has, a role is only
 * given by someone who holds every permission of that role, and an extra permission only by
 * someone who has it. Outside their own client nobody changes anything. Super administrators
 * ("Manage Clients") may do all of it.
 */

/** Every permission a user has: those of the role and the ones given to the user alone. */
const userPermissionNames = async (userId) => {
    const rows = await db.query(
        `SELECT p.permission FROM Permissions p
           JOIN RolePermissions rp ON rp.permission_id = p.id
           JOIN Users u ON u.role_id = rp.role_id
          WHERE u.id = :userId
         UNION
         SELECT p.permission FROM Permissions p
           JOIN UserPermissions up ON up.permission_id = p.id
          WHERE up.user_id = :userId`,
        { replacements: { userId }, type: db.QueryTypes.SELECT }
    );
    return new Set(rows.map((row) => row.permission));
};

const rolePermissionNames = async (roleId) => {
    const rows = await db.query(
        `SELECT p.permission FROM Permissions p
           JOIN RolePermissions rp ON rp.permission_id = p.id
          WHERE rp.role_id = :roleId`,
        { replacements: { roleId }, type: db.QueryTypes.SELECT }
    );
    return rows.map((row) => row.permission);
};

const permissionNamesByIds = async (ids) => {
    if (!ids.length) return [];
    const rows = await Permission.findAll({ where: { id: { [Op.in]: ids } }, attributes: ['permission'] });
    return rows.map((row) => row.permission);
};

const NOT_ALLOWED = 'You are not authorized!';

/**
 * Null when the signed-in user may make this change, otherwise the reason.
 * `target` is the account changed (none when one is created), `roleId` the role given,
 * `permissionIds` the extra permissions given (undefined when they are not changed).
 */
const userChangeError = async (req, { target = null, roleId, permissionIds } = {}) => {
    if (req?.tenant?.isSuperAdmin) return null;

    // Read now, not from the sign-in token: permissions taken away count at once.
    const own = await userPermissionNames(req.user.id);
    const holdsAll = (names) => [...names].every((name) => own.has(name));

    if (target) {
        if (req?.tenant?.clientId == null || Number(target.record_client_id) !== Number(req.tenant.clientId)) {
            return NOT_ALLOWED;
        }
        if (!holdsAll(await userPermissionNames(target.id))) {
            return 'You cannot change an account that has permissions you do not have';
        }
    }

    if (roleId != null && roleId !== '') {
        const role = await Role.findOne({ where: { id: roleId } });
        if (!role) return 'Role not found';
        if (role.record_client_id != null && Number(role.record_client_id) !== Number(req.tenant.clientId)) {
            return NOT_ALLOWED;
        }
        if (!holdsAll(await rolePermissionNames(role.id))) {
            return 'You cannot give a role that has permissions you do not have';
        }
    }

    if (permissionIds !== undefined && permissionIds !== null) {
        if (!holdsAll(await permissionNamesByIds(parsePermissionIds(permissionIds)))) {
            return 'You cannot give permissions you do not have';
        }
    }

    return null;
};

/**
 * The same limits for roles. Null when the signed-in user may change `role` (or create one, when
 * it is null), otherwise the reason. A role reaches everyone who has it, so changing it is changing
 * those accounts: each of them must be one this user could change, and so must the role itself.
 * A role without a client is shared by every client, so only a super administrator changes it.
 */
const roleChangeError = async (req, { role = null, permissionIds } = {}) => {
    if (req?.tenant?.isSuperAdmin) return null;

    const own = await userPermissionNames(req.user.id);
    const holdsAll = (names) => [...names].every((name) => own.has(name));

    if (role) {
        if (role.record_client_id == null || req?.tenant?.clientId == null ||
            Number(role.record_client_id) !== Number(req.tenant.clientId)) {
            return NOT_ALLOWED;
        }
        if (!holdsAll(await rolePermissionNames(role.id))) {
            return 'You cannot change a role that has permissions you do not have';
        }
        const members = await db.query('SELECT id FROM Users WHERE role_id = :roleId', {
            replacements: { roleId: role.id },
            type: db.QueryTypes.SELECT,
        });
        for (const { id } of members) {
            if (!holdsAll(await userPermissionNames(id))) {
                return 'You cannot change a role given to accounts that have permissions you do not have';
            }
        }
    }

    if (permissionIds !== undefined && permissionIds !== null) {
        if (!holdsAll(await permissionNamesByIds(parsePermissionIds(permissionIds)))) {
            return 'You cannot give permissions you do not have';
        }
    }

    return null;
};

module.exports = { userChangeError, roleChangeError, userPermissionNames };
