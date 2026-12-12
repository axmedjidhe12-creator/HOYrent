const { Op } = require('sequelize');
const db = require('../database');
const Property = require('../models/Property');
const RentalRequest = require('../models/RentalRequest');
const LandlordSubscription = require('../models/LandlordSubscription');
const SubscriptionBilling = require('../models/SubscriptionBilling');
const SubscriptionPlan = require('../models/SubscriptionPlan');
const { notExpiredWhere } = require('./subscriptionHelpers');

const CURRENCIES = ['ETB', 'USD', 'EUR', 'SOS'];

function emptyCurrencyMap() {
  return Object.fromEntries(CURRENCIES.map((c) => [c, 0]));
}

function addToCurrencyMap(map, currency, amount) {
  const key = CURRENCIES.includes(currency) ? currency : 'ETB';
  map[key] = (map[key] || 0) + Number(amount || 0);
  return map;
}

function centsToMajor(cents) {
  return Number(cents || 0) / 100;
}

function buildEmptySeries(days = 90) {
  const byDate = new Map();
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  for (let i = days - 1; i >= 0; i -= 1) {
    const day = new Date(today);
    day.setDate(today.getDate() - i);
    const key = day.toISOString().slice(0, 10);
    byDate.set(key, {
      date: key,
      ...emptyCurrencyMap(),
      total_major: 0,
    });
  }
  return byDate;
}

function subscriptionMonthlyCents(sub) {
  if (sub.custom_price_cents != null) return Number(sub.custom_price_cents);
  const plan = sub.SubscriptionPlan;
  if (plan?.price_cents != null) return Number(plan.price_cents);
  return 0;
}

function subscriptionCurrency(sub) {
  return sub.currency || sub.SubscriptionPlan?.currency || 'ETB';
}

/**
 * Platform-wide financial + rental portfolio metrics for admin dashboards.
 */
async function buildAdminFinance(clientFilter = {}) {
  const activitySince = new Date();
  activitySince.setDate(activitySince.getDate() - 90);
  activitySince.setHours(0, 0, 0, 0);

  const [
    activeSubs,
    pendingSubs,
    trialingSubs,
    cancelledSubs,
    paidGroups,
    awaitingGroups,
    failedCount,
    refundedCount,
    paidInvoices,
    propertiesActive,
    propertiesRented,
    propertiesPending,
    propertiesInactive,
    acceptedRequests,
    rejectedRequests,
    queueActive,
  ] = await Promise.all([
    LandlordSubscription.findAll({
      where: { ...clientFilter, status: 'active', ...notExpiredWhere() },
      include: [{ model: SubscriptionPlan, as: 'SubscriptionPlan' }],
    }),
    LandlordSubscription.count({ where: { ...clientFilter, status: 'pending' } }),
    LandlordSubscription.count({ where: { ...clientFilter, status: 'trialing' } }),
    LandlordSubscription.count({ where: { ...clientFilter, status: 'cancelled' } }),
    SubscriptionBilling.findAll({
      attributes: [
        'currency',
        [db.fn('SUM', db.col('amount_cents')), 'total_cents'],
        [db.fn('COUNT', db.col('id')), 'count'],
      ],
      where: { ...clientFilter, status: 'paid' },
      group: ['currency'],
      raw: true,
    }),
    SubscriptionBilling.findAll({
      attributes: [
        'currency',
        [db.fn('SUM', db.col('amount_cents')), 'total_cents'],
        [db.fn('COUNT', db.col('id')), 'count'],
      ],
      where: { ...clientFilter, status: 'awaiting_confirmation' },
      group: ['currency'],
      raw: true,
    }),
    SubscriptionBilling.count({ where: { ...clientFilter, status: 'failed' } }),
    SubscriptionBilling.count({ where: { ...clientFilter, status: 'refunded' } }),
    SubscriptionBilling.findAll({
      where: {
        ...clientFilter,
        status: 'paid',
        paid_at: { [Op.gte]: activitySince },
      },
      attributes: ['amount_cents', 'currency', 'paid_at'],
      raw: true,
    }),
    Property.count({
      where: { ...clientFilter, status: 'active', is_verified: true },
    }),
    Property.findAll({
      where: { ...clientFilter, status: 'rented' },
      attributes: ['price', 'currency'],
      raw: true,
    }),
    Property.count({
      where: { ...clientFilter, status: 'pending_verification' },
    }),
    Property.count({ where: { ...clientFilter, status: 'inactive' } }),
    RentalRequest.count({ where: { ...clientFilter, status: 'accepted' } }),
    RentalRequest.count({ where: { ...clientFilter, status: 'rejected' } }),
    RentalRequest.count({
      where: {
        ...clientFilter,
        status: { [Op.in]: ['pending', 'under_review'] },
      },
    }),
  ]);

  const activeListings = await Property.findAll({
    where: { ...clientFilter, status: 'active', is_verified: true },
    attributes: ['price', 'currency'],
    raw: true,
  });

  const mrrByCurrency = emptyCurrencyMap();
  const byPlanMap = new Map();

  for (const sub of activeSubs) {
    const cents = subscriptionMonthlyCents(sub);
    const currency = subscriptionCurrency(sub);
    addToCurrencyMap(mrrByCurrency, currency, cents);

    const planName = sub.SubscriptionPlan?.name || 'Unknown plan';
    const planKey = `${sub.plan_id}:${currency}`;
    const existing = byPlanMap.get(planKey) || {
      plan_id: sub.plan_id,
      name: planName,
      currency,
      count: 0,
      mrr_cents: 0,
    };
    existing.count += 1;
    existing.mrr_cents += cents;
    byPlanMap.set(planKey, existing);
  }

  // Include trialing in MRR as well (committed recurring)
  const trialingList = await LandlordSubscription.findAll({
    where: { ...clientFilter, status: 'trialing', ...notExpiredWhere() },
    include: [{ model: SubscriptionPlan, as: 'SubscriptionPlan' }],
  });
  for (const sub of trialingList) {
    const cents = subscriptionMonthlyCents(sub);
    const currency = subscriptionCurrency(sub);
    addToCurrencyMap(mrrByCurrency, currency, cents);
  }

  const paidRevenueByCurrency = emptyCurrencyMap();
  let paidCount = 0;
  for (const row of paidGroups) {
    addToCurrencyMap(paidRevenueByCurrency, row.currency, Number(row.total_cents || 0));
    paidCount += Number(row.count || 0);
  }

  const awaitingByCurrency = emptyCurrencyMap();
  let awaitingCount = 0;
  for (const row of awaitingGroups) {
    addToCurrencyMap(awaitingByCurrency, row.currency, Number(row.total_cents || 0));
    awaitingCount += Number(row.count || 0);
  }

  const revenueSeriesMap = buildEmptySeries(90);
  for (const invoice of paidInvoices) {
    const paidAt = invoice.paid_at ? new Date(invoice.paid_at) : null;
    if (!paidAt || Number.isNaN(paidAt.getTime())) continue;
    const key = paidAt.toISOString().slice(0, 10);
    const bucket = revenueSeriesMap.get(key);
    if (!bucket) continue;
    const major = centsToMajor(invoice.amount_cents);
    const currency = CURRENCIES.includes(invoice.currency) ? invoice.currency : 'ETB';
    bucket[currency] += major;
    bucket.total_major += major;
  }

  const rentedPortfolio = emptyCurrencyMap();
  for (const p of propertiesRented) {
    addToCurrencyMap(rentedPortfolio, p.currency || 'ETB', Number(p.price || 0));
  }

  const activePortfolio = emptyCurrencyMap();
  for (const p of activeListings) {
    addToCurrencyMap(activePortfolio, p.currency || 'ETB', Number(p.price || 0));
  }

  const rentedCount = propertiesRented.length;
  const listedForRent = propertiesActive + rentedCount;
  const occupancyRate =
    listedForRent > 0 ? Math.round((rentedCount / listedForRent) * 1000) / 10 : 0;

  const arrByCurrency = emptyCurrencyMap();
  for (const c of CURRENCIES) {
    arrByCurrency[c] = (mrrByCurrency[c] || 0) * 12;
  }

  return {
    subscriptions: {
      active: activeSubs.length,
      pending: pendingSubs,
      trialing: trialingSubs,
      cancelled: cancelledSubs,
      mrr_cents_by_currency: mrrByCurrency,
      arr_cents_by_currency: arrByCurrency,
      by_plan: Array.from(byPlanMap.values()).sort((a, b) => b.count - a.count),
    },
    billing: {
      paid_count: paidCount,
      paid_cents_by_currency: paidRevenueByCurrency,
      awaiting_count: awaitingCount,
      awaiting_cents_by_currency: awaitingByCurrency,
      failed_count: failedCount,
      refunded_count: refundedCount,
      revenue_series: Array.from(revenueSeriesMap.values()),
    },
    rentals: {
      active_listings: propertiesActive,
      rented: rentedCount,
      pending_verification: propertiesPending,
      inactive: propertiesInactive,
      occupancy_rate: occupancyRate,
      rented_monthly_by_currency: rentedPortfolio,
      active_listing_value_by_currency: activePortfolio,
      accepted_requests: acceptedRequests,
      rejected_requests: rejectedRequests,
      queue_active: queueActive,
    },
  };
}

/**
 * Landlord-scoped financial snapshot for the signed-in user.
 */
async function buildLandlordFinance(userId) {
  const [
    activeSub,
    pendingSub,
    properties,
    paidGroups,
    awaitingGroups,
    acceptedOnMine,
    queueOnMine,
  ] = await Promise.all([
    LandlordSubscription.findOne({
      where: {
        landlord_user_id: userId,
        status: { [Op.in]: ['active', 'trialing'] },
        ...notExpiredWhere(),
      },
      include: [{ model: SubscriptionPlan, as: 'SubscriptionPlan' }],
      order: [['id', 'DESC']],
    }),
    LandlordSubscription.findOne({
      where: { landlord_user_id: userId, status: 'pending' },
      include: [{ model: SubscriptionPlan, as: 'SubscriptionPlan' }],
      order: [['id', 'DESC']],
    }),
    Property.findAll({
      where: { landlord_id: userId, isRecordArchived: false },
      attributes: ['id', 'status', 'price', 'currency', 'is_verified', 'title'],
      raw: true,
    }),
    SubscriptionBilling.findAll({
      attributes: [
        'currency',
        [db.fn('SUM', db.col('amount_cents')), 'total_cents'],
        [db.fn('COUNT', db.col('id')), 'count'],
      ],
      where: { landlord_user_id: userId, status: 'paid' },
      group: ['currency'],
      raw: true,
    }),
    SubscriptionBilling.findAll({
      attributes: [
        'currency',
        [db.fn('SUM', db.col('amount_cents')), 'total_cents'],
        [db.fn('COUNT', db.col('id')), 'count'],
      ],
      where: { landlord_user_id: userId, status: 'awaiting_confirmation' },
      group: ['currency'],
      raw: true,
    }),
    RentalRequest.count({
      where: { status: 'accepted' },
      include: [
        {
          model: Property,
          as: 'RequestProperty',
          attributes: [],
          where: { landlord_id: userId },
          required: true,
        },
      ],
      distinct: true,
      col: 'id',
    }),
    RentalRequest.count({
      where: { status: { [Op.in]: ['pending', 'under_review'] } },
      include: [
        {
          model: Property,
          as: 'RequestProperty',
          attributes: [],
          where: { landlord_id: userId },
          required: true,
        },
      ],
      distinct: true,
      col: 'id',
    }),
  ]);

  const counts = {
    total: properties.length,
    active: 0,
    rented: 0,
    pending: 0,
    inactive: 0,
  };
  const rentedIncome = emptyCurrencyMap();
  const listingValue = emptyCurrencyMap();

  for (const p of properties) {
    if (p.status === 'active') counts.active += 1;
    else if (p.status === 'rented') counts.rented += 1;
    else if (p.status === 'pending_verification') counts.pending += 1;
    else if (p.status === 'inactive') counts.inactive += 1;

    if (p.status === 'rented') {
      addToCurrencyMap(rentedIncome, p.currency || 'ETB', Number(p.price || 0));
    }
    if (p.status === 'active' || p.status === 'rented') {
      addToCurrencyMap(listingValue, p.currency || 'ETB', Number(p.price || 0));
    }
  }

  const listed = counts.active + counts.rented;
  const occupancyRate =
    listed > 0 ? Math.round((counts.rented / listed) * 1000) / 10 : 0;

  const paidByCurrency = emptyCurrencyMap();
  for (const row of paidGroups) {
    addToCurrencyMap(paidByCurrency, row.currency, Number(row.total_cents || 0));
  }
  const awaitingByCurrency = emptyCurrencyMap();
  let awaitingCount = 0;
  for (const row of awaitingGroups) {
    addToCurrencyMap(awaitingByCurrency, row.currency, Number(row.total_cents || 0));
    awaitingCount += Number(row.count || 0);
  }

  const plan = activeSub?.SubscriptionPlan;
  const monthlyCents = activeSub ? subscriptionMonthlyCents(activeSub) : null;

  return {
    subscription: activeSub
      ? {
          status: activeSub.status,
          plan_name: plan?.name || null,
          plan_code: plan?.code || null,
          monthly_cents: monthlyCents,
          currency: subscriptionCurrency(activeSub),
          expires_at: activeSub.expires_at,
          max_properties: plan?.max_properties ?? null,
        }
      : pendingSub
        ? {
            status: 'pending',
            plan_name: pendingSub.SubscriptionPlan?.name || null,
            plan_code: pendingSub.SubscriptionPlan?.code || null,
            monthly_cents: subscriptionMonthlyCents(pendingSub),
            currency: subscriptionCurrency(pendingSub),
            expires_at: null,
            max_properties: pendingSub.SubscriptionPlan?.max_properties ?? null,
          }
        : null,
    properties: counts,
    rentals: {
      occupancy_rate: occupancyRate,
      rented_monthly_by_currency: rentedIncome,
      portfolio_value_by_currency: listingValue,
      accepted_leases: acceptedOnMine,
      queue_active: queueOnMine,
    },
    billing: {
      paid_cents_by_currency: paidByCurrency,
      awaiting_count: awaitingCount,
      awaiting_cents_by_currency: awaitingByCurrency,
    },
  };
}

/**
 * Tenant-scoped request / spend snapshot.
 */
async function buildTenantFinance(userId) {
  const [pending, underReview, accepted, rejected, cancelled, acceptedProps] =
    await Promise.all([
      RentalRequest.count({ where: { tenant_id: userId, status: 'pending' } }),
      RentalRequest.count({
        where: { tenant_id: userId, status: 'under_review' },
      }),
      RentalRequest.count({ where: { tenant_id: userId, status: 'accepted' } }),
      RentalRequest.count({ where: { tenant_id: userId, status: 'rejected' } }),
      RentalRequest.count({ where: { tenant_id: userId, status: 'cancelled' } }),
      RentalRequest.findAll({
        where: { tenant_id: userId, status: 'accepted' },
        include: [
          {
            model: Property,
            as: 'RequestProperty',
            attributes: ['id', 'title', 'price', 'currency', 'city'],
          },
        ],
        order: [['id', 'DESC']],
        limit: 10,
      }),
    ]);

  const rentByCurrency = emptyCurrencyMap();
  const leases = acceptedProps.map((req) => {
    const prop = req.RequestProperty;
    if (prop?.price != null) {
      addToCurrencyMap(rentByCurrency, prop.currency || 'ETB', Number(prop.price || 0));
    }
    return {
      request_id: req.id,
      property_id: prop?.id,
      title: prop?.title,
      price: prop?.price,
      currency: prop?.currency,
      city: prop?.city,
    };
  });

  return {
    requests: {
      pending,
      under_review: underReview,
      accepted,
      rejected,
      cancelled,
      active_queue: pending + underReview,
    },
    leases: {
      count: accepted,
      monthly_rent_by_currency: rentByCurrency,
      items: leases,
    },
  };
}

module.exports = {
  CURRENCIES,
  emptyCurrencyMap,
  centsToMajor,
  buildAdminFinance,
  buildLandlordFinance,
  buildTenantFinance,
};
