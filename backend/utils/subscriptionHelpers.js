const { Op } = require('sequelize');
const Property = require('../models/Property');
const LandlordSubscription = require('../models/LandlordSubscription');
const SubscriptionPlan = require('../models/SubscriptionPlan');

const ACTIVE_STATUSES = ['active', 'trialing'];
const ALLOWED_CURRENCIES = ['ETB', 'USD', 'EUR', 'SOS'];

function normalizeCurrency(value, fallback = 'ETB') {
    const currency = String(value || fallback).toUpperCase();
    return ALLOWED_CURRENCIES.includes(currency) ? currency : fallback;
}

async function countLandlordProperties(userId) {
    return Property.scope('nonArchivedActive').count({
        where: { landlord_id: userId },
    });
}

/** A subscription counts as live only until its expiry date (no date = no expiry). */
function notExpiredWhere(now = new Date()) {
    return {
        [Op.or]: [{ expires_at: null }, { expires_at: { [Op.gt]: now } }],
    };
}

async function getActiveSubscription(userId) {
    return LandlordSubscription.findOne({
        where: {
            landlord_user_id: userId,
            status: { [Op.in]: ACTIVE_STATUSES },
            ...notExpiredWhere(),
        },
        include: [
            {
                model: SubscriptionPlan,
                as: 'SubscriptionPlan',
            },
        ],
        order: [['id', 'DESC']],
    });
}

/** The most recent subscription that is still marked active but whose period has ended. */
async function getExpiredSubscription(userId) {
    return LandlordSubscription.findOne({
        where: {
            landlord_user_id: userId,
            status: { [Op.in]: ACTIVE_STATUSES },
            expires_at: { [Op.lte]: new Date() },
        },
        include: [
            {
                model: SubscriptionPlan,
                as: 'SubscriptionPlan',
            },
        ],
        order: [['expires_at', 'DESC']],
    });
}

async function getLatestSubscription(userId) {
    return LandlordSubscription.findOne({
        where: { landlord_user_id: userId },
        include: [
            {
                model: SubscriptionPlan,
                as: 'SubscriptionPlan',
            },
        ],
        order: [['id', 'DESC']],
    });
}

async function getPendingSubscription(userId) {
    return LandlordSubscription.findOne({
        where: {
            landlord_user_id: userId,
            status: 'pending',
        },
        include: [
            {
                model: SubscriptionPlan,
                as: 'SubscriptionPlan',
            },
        ],
        order: [['id', 'DESC']],
    });
}

function formatPrice(priceCents, currency) {
    if (priceCents == null) return 'Custom';
    const amount = (Number(priceCents) / 100).toLocaleString(undefined, {
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
    });
    return `${amount} ${currency || 'ETB'}`;
}

async function assertCanAddProperty(userId) {
    const current = await countLandlordProperties(userId);
    const subscription = await getActiveSubscription(userId);

    if (!subscription) {
        const expired = await getExpiredSubscription(userId);
        return {
            allowed: false,
            limit: 0,
            current,
            planName: null,
            message: expired
                ? `Your ${expired.SubscriptionPlan?.name || ''} subscription expired on ${new Date(expired.expires_at).toISOString().slice(0, 10)}. Renew it under Subscription to add properties.`.replace('Your  ', 'Your ')
                : 'An active subscription is required before adding properties. Choose a plan under Subscription.',
        };
    }

    const plan = subscription.SubscriptionPlan;
    const limit = plan?.max_properties;
    const planName = plan?.name || 'current';

    if (limit == null) {
        return {
            allowed: true,
            limit: null,
            current,
            planName,
            message: null,
        };
    }

    if (current >= limit) {
        return {
            allowed: false,
            limit,
            current,
            planName,
            message: `Your ${planName} plan allows up to ${limit} properties (${current} in use). Upgrade to add more.`,
        };
    }

    return {
        allowed: true,
        limit,
        current,
        planName,
        message: null,
    };
}

async function assertPlanChangeAllowed(userId, plan) {
    const current = await countLandlordProperties(userId);
    const limit = plan?.max_properties;

    if (limit == null) {
        return { allowed: true, current, limit: null, message: null };
    }

    if (current > limit) {
        return {
            allowed: false,
            current,
            limit,
            message: `You currently have ${current} properties. The ${plan.name} plan allows at most ${limit}. Remove or archive properties before downgrading.`,
        };
    }

    return { allowed: true, current, limit, message: null };
}

function isExpired(subscription, now = new Date()) {
    return Boolean(subscription?.expires_at && new Date(subscription.expires_at) <= now);
}

function buildUsagePayload(subscription, current, pending = null, expired = null) {
    const isLive =
        subscription && ACTIVE_STATUSES.includes(subscription.status) && !isExpired(subscription);
    const plan = isLive ? subscription.SubscriptionPlan || null : null;
    const limit = isLive ? plan?.max_properties ?? null : 0;
    const priceCents = isLive
        ? subscription?.custom_price_cents != null
            ? subscription.custom_price_cents
            : plan?.price_cents
        : null;
    const currency = isLive
        ? subscription?.currency || plan?.currency || 'ETB'
        : null;

    return {
        subscription: isLive ? subscription : null,
        pending: pending || null,
        expired: expired || null,
        plan,
        usage: {
            current,
            limit,
            remaining: limit == null ? null : Math.max(limit - current, 0),
        },
        billing: {
            price_cents: priceCents,
            currency,
            display: isLive ? formatPrice(priceCents, currency) : '—',
        },
    };
}

function slugifyPlanCode(value) {
    return String(value || '')
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 64);
}

function generateInvoiceNumber() {
    const stamp = Date.now().toString(36).toUpperCase();
    const rand = Math.floor(Math.random() * 1000)
        .toString()
        .padStart(3, '0');
    return `INV-${stamp}-${rand}`;
}

function addMonths(date, months = 1) {
    const next = new Date(date);
    next.setMonth(next.getMonth() + months);
    return next;
}

module.exports = {
    ALLOWED_CURRENCIES,
    ACTIVE_STATUSES,
    normalizeCurrency,
    countLandlordProperties,
    notExpiredWhere,
    isExpired,
    getActiveSubscription,
    getExpiredSubscription,
    getLatestSubscription,
    getPendingSubscription,
    assertCanAddProperty,
    assertPlanChangeAllowed,
    buildUsagePayload,
    formatPrice,
    slugifyPlanCode,
    generateInvoiceNumber,
    addMonths,
};
