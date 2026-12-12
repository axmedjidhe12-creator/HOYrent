const db = require('../database');
const Permission = require('../models/Permission');
const { parsePermissionIds, getRolePermissionIds } = require('./permissionHelpers');

/**
 * Role hierarchy helpers.
 *
 * Roles form a tree through `Role.parent`:
 *   Super Admin (1)
 *     └─ HR Manager (2)
 *          ├─ Landlord (3)
 *          ├─ Tenant (4)
 *          └─ Inspector (5)
 *
 * A non-super-admin may only assign, edit or delete users whose role sits
 * BELOW their own role in this tree. Super admins can manage every role.
 */

function collectDescendantIds(roles, parentId) {
    const ids = [];
    const children = roles.filter((role) => role.parent === parentId);
    for (const child of children) {
        ids.push(child.id, ...collectDescendantIds(roles, child.id));
    }
    return ids;
}

/**
 * Returns null when the requester may manage every role (super admin),
 * otherwise the array of role ids strictly below the requester's role.
 */
async function getManageableRoleIds(req) {
    if (req?.tenant?.isSuperAdmin) return null;

    const myRoleId = await getUserRoleId(req.user.id);
    if (!myRoleId) return [];

    const [roles] = await db.query('SELECT id, parent FROM Roles');
    return collectDescendantIds(roles, myRoleId);
}

// Raw queries: `Users.role_id` and `Roles.parent` are added by associations in
// server.js, not by the model definitions, so they are read with SQL directly.
async function getUserRoleId(userId) {
    const [rows] = await db.query('SELECT role_id FROM Users WHERE id = ?', { replacements: [userId] });
    return rows[0]?.role_id ?? null;
}

function canManageRole(manageableIds, roleId) {
    if (manageableIds === null) return true;
    return manageableIds.includes(Number(roleId));
}

const FORBIDDEN_MESSAGE = 'You can only manage users with a role below your own.';

/**
 * Express middleware for POST / PUT / DELETE on users.
 * - The role being assigned (body.role) must be manageable.
 * - On update/delete, the target user's current role must be manageable too.
 *   Users may still update their own record, but not change their own role.
 */
function enforceRoleHierarchy({ checkTarget = false } = {}) {
    return async (req, res, next) => {
        try {
            const manageable = await getManageableRoleIds(req);
            if (manageable === null) return next();

            const targetId = req.body?.id;
            const isSelf = checkTarget && targetId && Number(targetId) === Number(req.user.id);

            if (checkTarget && targetId && !isSelf) {
                const targetRoleId = await getUserRoleId(targetId);
                if (targetRoleId && !canManageRole(manageable, targetRoleId)) {
                    return res.status(403).json({ error: true, message: FORBIDDEN_MESSAGE });
                }
            }

            const requestedRole = req.body?.role;
            if (requestedRole !== undefined && requestedRole !== null && requestedRole !== '') {
                if (isSelf) {
                    if (Number(requestedRole) !== Number(await getUserRoleId(req.user.id))) {
                        return res.status(403).json({ error: true, message: 'You cannot change your own role.' });
                    }
                } else if (!canManageRole(manageable, requestedRole)) {
                    return res.status(403).json({ error: true, message: FORBIDDEN_MESSAGE });
                }
            } else if (!checkTarget) {
                // Creating a user without a role is not allowed for non-super-admins.
                return res.status(403).json({ error: true, message: FORBIDDEN_MESSAGE });
            }

            // Extra privileges: a non-super-admin may only grant permissions they hold
            // themselves (or that the target role already includes).
            const requestedPermissionIds = parsePermissionIds(req.body?.permissions);
            if (requestedPermissionIds.length) {
                let roleIdForCheck = requestedRole;
                if (!roleIdForCheck && targetId) {
                    roleIdForCheck = await getUserRoleId(targetId);
                }
                const rolePermissionIds = new Set(await getRolePermissionIds(roleIdForCheck));
                const myPermissionNames = new Set(req.user?.permissions ?? []);
                const requested = await Permission.findAll({
                    where: { id: requestedPermissionIds },
                    attributes: ['id', 'permission'],
                    raw: true,
                });
                const notAllowed = requested.filter(
                    (p) => !rolePermissionIds.has(p.id) && !myPermissionNames.has(p.permission)
                );
                if (notAllowed.length) {
                    return res.status(403).json({
                        error: true,
                        message: `You cannot grant permissions you do not have: ${notAllowed
                            .map((p) => p.permission)
                            .join(', ')}`,
                    });
                }
            }

            return next();
        } catch (err) {
            return next(err);
        }
    };
}

module.exports = {
    collectDescendantIds,
    getManageableRoleIds,
    canManageRole,
    enforceRoleHierarchy,
};
