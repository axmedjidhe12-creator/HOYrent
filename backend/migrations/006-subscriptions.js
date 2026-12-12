const SubscriptionPlan = require('../models/SubscriptionPlan');
const LandlordSubscription = require('../models/LandlordSubscription');
const {
    ensurePermissionTables,
    upsertPermission,
    ensureRolePermission,
    ensureUserPermission,
} = require('./helpers/permissionSql');

const PLANS = [
    {
        id: 1,
        code: 'starter',
        name: 'Starter',
        price_cents: 1000,
        currency: 'USD',
        min_properties: 1,
        max_properties: 3,
        is_active: true,
        sort_order: 1,
    },
    {
        id: 2,
        code: 'professional',
        name: 'Professional',
        price_cents: 3000,
        currency: 'USD',
        min_properties: 4,
        max_properties: 20,
        is_active: true,
        sort_order: 2,
    },
    {
        id: 3,
        code: 'enterprise',
        name: 'Enterprise',
        price_cents: null,
        currency: 'USD',
        min_properties: null,
        max_properties: null,
        is_active: true,
        sort_order: 3,
    },
];

const subscriptionsMigration = async () => {
    await SubscriptionPlan.sync();
    await LandlordSubscription.sync();

    // for (const plan of PLANS) {
    //     await SubscriptionPlan.upsert(plan);
    // }

    await ensurePermissionTables();

    await upsertPermission({
        id: 37,
        permission: 'View Subscription',
        category_id: 3,
        grouped_under: 'Subscriptions',
    });
    await upsertPermission({
        id: 38,
        permission: 'Manage Own Subscription',
        category_id: 3,
        grouped_under: 'Subscriptions',
    });
    await upsertPermission({
        id: 39,
        permission: 'Manage Subscriptions',
        category_id: 3,
        grouped_under: 'Subscriptions',
    });

    // Super Admin (role 1) + user 1
    for (const permissionId of [37, 38, 39]) {
        await ensureRolePermission(1, permissionId, 1);
        await ensureUserPermission(1, permissionId);
    }

    // Landlord (role 3)
    await ensureRolePermission(3, 37, 0);
    await ensureRolePermission(3, 38, 0);

    // Inspector (role 5) — admin-style subscription management
    await ensureRolePermission(5, 37, 0);
    await ensureRolePermission(5, 39, 0);
};

module.exports = subscriptionsMigration;
