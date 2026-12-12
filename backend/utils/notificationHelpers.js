const { Op } = require('sequelize');
const Notification = require('../models/Notification');
const User = require('../models/User');
const Role = require('../models/Role');
const Permission = require('../models/Permission');

const ADMIN_PERMISSIONS = [
  'Manage Clients',
  'Manage Verifications',
  'View Admin Dashboard',
  'Verify Landlords',
  'Verify Properties',
  'Manage Subscriptions',
];

/**
 * Create a single in-app notification for one user.
 * Failures are logged and never throw — callers should not break business flows.
 */
async function notifyUser({
  toUserId,
  fromUserId = null,
  type = 'general',
  message,
  link = null,
  io = null,
}) {
  if (!toUserId || !message) return null;
  if (fromUserId && Number(fromUserId) === Number(toUserId)) return null;

  try {
    const notification = await Notification.create({
      to_user: toUserId,
      from_user: fromUserId || null,
      type,
      message,
      link,
      seen: false,
    });

    if (io?.emit) {
      io.emit('newNotification', {
        ...notification.toJSON(),
        to_user: toUserId,
      });
    }

    return notification;
  } catch (err) {
    console.error('notifyUser failed:', err?.message || err);
    return null;
  }
}

async function findAdminUserIds({ excludeIds = [] } = {}) {
  const exclude = excludeIds.filter(Boolean).map(Number);

  const users = await User.findAll({
    where: {
      ...(exclude.length ? { id: { [Op.notIn]: exclude } } : {}),
    },
    attributes: ['id', 'role_id'],
    include: [
      {
        model: Permission,
        attributes: ['permission'],
        through: { attributes: [] },
        required: false,
      },
      {
        model: Role,
        as: 'roles',
        attributes: ['id', 'role'],
        required: false,
        include: [
          {
            model: Permission,
            attributes: ['permission'],
            through: { attributes: [] },
            required: false,
          },
        ],
      },
    ],
  });

  return users
    .filter((user) => {
      if (Number(user.role_id) === 1) return true;
      const perms = [
        ...(user.Permissions || []).map((p) => p.permission),
        ...(user.roles?.Permissions || []).map((p) => p.permission),
      ];
      return ADMIN_PERMISSIONS.some((p) => perms.includes(p));
    })
    .map((user) => user.id);
}

/**
 * Notify platform admins (Super Admin + verification/subscription managers).
 */
async function notifyAdmins({
  fromUserId = null,
  type = 'admin',
  message,
  link = null,
  io = null,
  excludeIds = [],
} = {}) {
  try {
    const adminIds = await findAdminUserIds({
      excludeIds: [...excludeIds, fromUserId].filter(Boolean),
    });

    const results = await Promise.all(
      adminIds.map((toUserId) =>
        notifyUser({ toUserId, fromUserId, type, message, link, io })
      )
    );
    return results.filter(Boolean);
  } catch (err) {
    console.error('notifyAdmins failed:', err?.message || err);
    return [];
  }
}

module.exports = {
  notifyUser,
  notifyAdmins,
  findAdminUserIds,
  ADMIN_PERMISSIONS,
};
