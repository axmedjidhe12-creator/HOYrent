const { Op } = require('sequelize');
const RolePermission = require('../models/RolePermission');
const UserPermission = require('../models/UserPermission');
const User = require('../models/User');

const parsePermissionIds = (value) => {
  if (value == null || value === '') return [];
  const list = Array.isArray(value) ? value : String(value).split(',');
  return [
    ...new Set(
      list
        .map((id) => parseInt(id, 10))
        .filter((id) => Number.isInteger(id) && !Number.isNaN(id))
    ),
  ];
};

const getRolePermissionIds = async (roleId) => {
  if (!roleId) return [];
  const rows = await RolePermission.findAll({
    where: { role_id: roleId },
    attributes: ['permission_id'],
  });
  return rows.map((row) => row.permission_id);
};

/**
 * Persist only permissions that are NOT already granted by the role.
 * Role permissions are inherited at login/authorization time.
 */
const replaceUserExtraPermissions = async ({
  userId,
  roleId,
  permissionIds,
  addedBy = null,
}) => {
  const requested = parsePermissionIds(permissionIds);
  const rolePermissionIds = await getRolePermissionIds(roleId);
  const roleSet = new Set(rolePermissionIds);
  const extras = requested.filter((id) => !roleSet.has(id));

  await UserPermission.destroy({ where: { user_id: userId } });

  for (const permissionId of extras) {
    await UserPermission.create({
      user_id: userId,
      permission_id: permissionId,
      added_by: addedBy,
    });
  }

  return extras;
};

/**
 * Role permissions are inherited. When a role's grants change, clear direct
 * UserPermission rows for that role's members so old snapshots cannot stick
 * (including permissions already removed from the role before this fix).
 *
 * Intentional per-user extras must be re-granted after a role permission edit.
 */
const pruneUserPermissionsForRoleChange = async (roleId) => {
  const users = await User.findAll({
    where: { role_id: roleId },
    attributes: ['id'],
  });
  const userIds = users.map((user) => user.id);
  if (!userIds.length) return;

  await UserPermission.destroy({
    where: {
      user_id: { [Op.in]: userIds },
    },
  });
};

module.exports = {
  parsePermissionIds,
  getRolePermissionIds,
  replaceUserExtraPermissions,
  pruneUserPermissionsForRoleChange,
};
