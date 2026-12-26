const { Op } = require('sequelize');
const Notification = require('../models/Notification');
const User = require('../models/User');
const Role = require('../models/Role');
const Permission = require('../models/Permission');
const { pushNotification } = require('./pushNotifications');

const ADMIN_PERMISSIONS = [
  'Manage Clients',
  'Manage Verifications',
  'View Admin Dashboard',
  'Verify Landlords',
  'Verify Properties',
  'Manage Subscriptions',
];

/**
 * Who hears about what: only the people whose permission covers that kind of work.
 * Super Admin hears about all of it.
 */
const NOTIFY = {
  landlords: ['Verify Landlords', 'Manage Verifications'],
  properties: ['Verify Properties', 'Manage Verifications'],
  rentalRequests: ['Manage Rental Queue'],
  billing: ['Manage Subscriptions'],
};

/** Landlords and tenants are who these notifications are about, never the ones who check them. */
const PARTY_ROLE_IDS = [3, 4];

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

    // To the person's phones as well, without waiting: a slow push service never holds up the request.
    pushNotification(notification);

    return notification;
  } catch (err) {
    console.error('notifyUser failed:', err?.message || err);
    return null;
  }
}

async function findAdminUserIds({ excludeIds = [], permissions = ADMIN_PERMISSIONS } = {}) {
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
      if (PARTY_ROLE_IDS.includes(Number(user.role_id))) return false;
      const perms = [
        ...(user.Permissions || []).map((p) => p.permission),
        ...(user.roles?.Permissions || []).map((p) => p.permission),
      ];
      return permissions.some((p) => perms.includes(p));
    })
    .map((user) => user.id);
}

/**
 * Notify Super Admin and the staff whose `permissions` cover this kind of work (one of NOTIFY).
 */
async function notifyAdmins({
  fromUserId = null,
  type = 'admin',
  message,
  link = null,
  io = null,
  excludeIds = [],
  permissions = ADMIN_PERMISSIONS,
} = {}) {
  try {
    const adminIds = await findAdminUserIds({
      excludeIds: [...excludeIds, fromUserId].filter(Boolean),
      permissions,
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
  NOTIFY,
};
