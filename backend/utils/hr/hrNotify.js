const db = require('../../database');
const { notifyUser } = require('../notificationHelpers');

/**
 * Notify every active user of the organisation who holds any of the given
 * permissions (directly or through their role). Uses the existing
 * Notifications infrastructure; never throws.
 */
async function notifyPermissionHolders(req, { permissions, message, link = null, type = 'hr', excludeUserIds = [] }) {
    try {
        const companyId = req?.tenant?.companyId ?? req?.user?.company ?? null;
        const [rows] = await db.query(
            `SELECT DISTINCT u.id
             FROM Users u
             JOIN Permissions p ON p.permission IN (:permissions)
             LEFT JOIN UserPermissions up ON up.user_id = u.id AND up.permission_id = p.id
             LEFT JOIN RolePermissions rp ON rp.role_id = u.role_id AND rp.permission_id = p.id
             WHERE (up.id IS NOT NULL OR rp.id IS NOT NULL)
               AND u.active = 1
               AND (u.record_company_id = :companyId OR u.role_id = 1)`,
            { replacements: { permissions, companyId } }
        );
        const exclude = new Set([...excludeUserIds, req?.user?.id].filter(Boolean).map(Number));
        const ids = rows.map((r) => r.id).filter((id) => !exclude.has(Number(id)));
        await Promise.all(
            ids.map((toUserId) =>
                notifyUser({ toUserId, fromUserId: req?.user?.id ?? null, type, message, link, io: req?.app?.locals?.io })
            )
        );
        return ids.length;
    } catch (err) {
        console.error('notifyPermissionHolders failed:', err?.message || err);
        return 0;
    }
}

/** Notify the login account linked to an employee record, if any. */
async function notifyEmployee(req, employeeId, { message, link = null, type = 'hr' }) {
    try {
        const [rows] = await db.query('SELECT id FROM Users WHERE employee_id = ? AND active = 1', {
            replacements: [employeeId],
        });
        await Promise.all(
            rows.map((r) =>
                notifyUser({ toUserId: r.id, fromUserId: req?.user?.id ?? null, type, message, link, io: req?.app?.locals?.io })
            )
        );
        return rows.length;
    } catch (err) {
        console.error('notifyEmployee failed:', err?.message || err);
        return 0;
    }
}

module.exports = { notifyPermissionHolders, notifyEmployee };
