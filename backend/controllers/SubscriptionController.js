const express = require('express');
const route = express.Router();
const { Op } = require('sequelize');
const verifyRoles = require('../middlewares/verifyRoles');
const Roles = require('../roles');
const SubscriptionPlan = require('../models/SubscriptionPlan');
const LandlordSubscription = require('../models/LandlordSubscription');
const SubscriptionBilling = require('../models/SubscriptionBilling');
const User = require('../models/User');
const {
    normalizeCurrency,
    countLandlordProperties,
    getActiveSubscription,
    getExpiredSubscription,
    getPendingSubscription,
    assertPlanChangeAllowed,
    buildUsagePayload,
    slugifyPlanCode,
    generateInvoiceNumber,
    addMonths,
} = require('../utils/subscriptionHelpers');
const { notifyUser, notifyAdmins, NOTIFY } = require('../utils/notificationHelpers');

const PAYMENT_METHODS = ['bank_transfer', 'mobile_money', 'card_manual', 'cash', 'other'];
const BILLING_STATUSES = [
    'pending_payment',
    'awaiting_confirmation',
    'paid',
    'failed',
    'cancelled',
    'refunded',
];

function tenantStamp(req) {
    return {
        record_client_id: req?.tenant?.clientId ?? req?.user?.client ?? null,
        record_company_id: req?.tenant?.companyId ?? req?.user?.company ?? null,
    };
}

function assertTenantAccess(req, record) {
    if (req?.tenant?.isSuperAdmin) return true;
    return record?.record_client_id === req?.tenant?.clientId;
}

async function activateSubscription(subscription, { expiresAt } = {}) {
    subscription.status = 'active';
    if (!subscription.started_at) subscription.started_at = new Date();
    if (expiresAt !== undefined) subscription.expires_at = expiresAt;
    else if (!subscription.expires_at) {
        subscription.expires_at = addMonths(subscription.started_at || new Date(), 1);
    }
    await subscription.save();

    await LandlordSubscription.update(
        { status: 'cancelled' },
        {
            where: {
                landlord_user_id: subscription.landlord_user_id,
                id: { [Op.ne]: subscription.id },
                status: { [Op.in]: ['active', 'trialing', 'pending'] },
            },
        }
    );
    return subscription;
}

// ——— Plans ———

route.get('/plans', verifyRoles(Roles?.subscription_viewRoles), async (req, res) => {
    try {
        const isAdmin = (req.user?.permissions || []).some((p) =>
            ['Manage Subscriptions', 'Manage Clients'].includes(p)
        );
        const plans = isAdmin
            ? await SubscriptionPlan.findAll({
                order: [['sort_order', 'ASC'], ['id', 'ASC']],
            })
            : await SubscriptionPlan.scope('active').findAll({
                order: [['sort_order', 'ASC'], ['id', 'ASC']],
            });
        res.json(plans);
    } catch (e) {
        res.json({ error: true, message: e?.message || 'Something went wrong' });
    }
});

route.post('/plans', verifyRoles(Roles?.subscription_adminRoles), async (req, res) => {
    try {
        const {
            code,
            name,
            description,
            price_cents,
            price,
            currency,
            min_properties,
            max_properties,
            is_active = true,
            sort_order = 0,
        } = req.body || {};

        if (!name) {
            return res.json({ error: true, message: 'Plan name is required' });
        }

        const planCode = slugifyPlanCode(code || name);
        if (!planCode) {
            return res.json({ error: true, message: 'Valid plan code is required' });
        }

        const existing = await SubscriptionPlan.findOne({ where: { code: planCode } });
        if (existing) {
            return res.json({ error: true, message: 'A plan with this code already exists' });
        }

        const cents =
            price_cents != null && price_cents !== ''
                ? Number(price_cents)
                : price != null && price !== ''
                    ? Math.round(Number(price) * 100)
                    : null;

        const plan = await SubscriptionPlan.create({
            code: planCode,
            name,
            description: description || null,
            price_cents: Number.isFinite(cents) ? cents : null,
            currency: normalizeCurrency(currency, 'ETB'),
            min_properties:
                min_properties === '' || min_properties == null
                    ? null
                    : Number(min_properties),
            max_properties:
                max_properties === '' || max_properties == null
                    ? null
                    : Number(max_properties),
            is_active: Boolean(is_active),
            sort_order: Number(sort_order) || 0,
        });

        res.json({ message: 'Plan created', plan });
    } catch (e) {
        res.json({ error: true, message: e?.message || 'Something went wrong' });
    }
});

route.put('/plans/:id', verifyRoles(Roles?.subscription_adminRoles), async (req, res) => {
    try {
        const plan = await SubscriptionPlan.findByPk(Number(req.params.id));
        if (!plan) {
            return res.json({ error: true, message: 'Plan not found' });
        }

        const {
            code,
            name,
            description,
            price_cents,
            price,
            currency,
            min_properties,
            max_properties,
            is_active,
            sort_order,
        } = req.body || {};

        if (code != null) {
            const planCode = slugifyPlanCode(code);
            if (!planCode) {
                return res.json({ error: true, message: 'Valid plan code is required' });
            }
            const clash = await SubscriptionPlan.findOne({
                where: { code: planCode, id: { [Op.ne]: plan.id } },
            });
            if (clash) {
                return res.json({ error: true, message: 'A plan with this code already exists' });
            }
            plan.code = planCode;
        }
        if (name != null) plan.name = name;
        if (description !== undefined) plan.description = description || null;
        if (currency != null) plan.currency = normalizeCurrency(currency, plan.currency);

        if (price_cents !== undefined || price !== undefined) {
            if (price_cents === null || price === null) {
                plan.price_cents = null;
            } else if (price_cents !== undefined && price_cents !== '') {
                plan.price_cents = Number(price_cents);
            } else if (price !== undefined && price !== '') {
                plan.price_cents = Math.round(Number(price) * 100);
            }
        }

        if (min_properties !== undefined) {
            plan.min_properties =
                min_properties === '' || min_properties == null
                    ? null
                    : Number(min_properties);
        }
        if (max_properties !== undefined) {
            plan.max_properties =
                max_properties === '' || max_properties == null
                    ? null
                    : Number(max_properties);
        }
        if (is_active !== undefined) plan.is_active = Boolean(is_active);
        if (sort_order !== undefined) plan.sort_order = Number(sort_order) || 0;

        await plan.save();
        res.json({ message: 'Plan updated', plan });
    } catch (e) {
        res.json({ error: true, message: e?.message || 'Something went wrong' });
    }
});

// ——— Billing (landlord + admin) ———

route.get('/billing/me', verifyRoles(Roles?.subscription_viewRoles), async (req, res) => {
    try {
        const invoices = await SubscriptionBilling.findAll({
            where: { landlord_user_id: req.user.id },
            include: [
                { model: SubscriptionPlan, as: 'BillingPlan' },
                { model: LandlordSubscription, as: 'BillingSubscription' },
            ],
            order: [['id', 'DESC']],
        });
        res.json(invoices);
    } catch (e) {
        res.json({ error: true, message: e?.message || 'Something went wrong' });
    }
});

/**
 * Single entry-point: create invoice + pending subscription only when payment is submitted.
 * Opening checkout / clicking Subscribe must NOT call this.
 */
route.post(
    '/billing/subscribe',
    verifyRoles(Roles?.subscription_manageOwnRoles),
    async (req, res) => {
        try {
            const {
                plan_id,
                plan_code,
                payment_method,
                payment_reference,
                notes,
            } = req.body || {};

            if (!plan_id && !plan_code) {
                return res.json({ error: true, message: 'plan_id or plan_code is required' });
            }
            if (!PAYMENT_METHODS.includes(payment_method)) {
                return res.json({
                    error: true,
                    message: 'Valid payment_method is required',
                });
            }

            const plan = await SubscriptionPlan.findOne({
                where: plan_id
                    ? { id: plan_id, is_active: true }
                    : { code: plan_code, is_active: true },
            });
            if (!plan) {
                return res.json({ error: true, message: 'Plan not found' });
            }
            if (plan.price_cents == null) {
                return res.json({
                    error: true,
                    message: 'This plan requires administrator assignment (custom pricing).',
                });
            }

            const changeCheck = await assertPlanChangeAllowed(req.user.id, plan);
            if (!changeCheck.allowed) {
                return res.json({ error: true, message: changeCheck.message });
            }

            // Block duplicate in-flight payments for the same plan
            const alreadyWaiting = await SubscriptionBilling.findOne({
                where: {
                    landlord_user_id: req.user.id,
                    plan_id: plan.id,
                    status: 'awaiting_confirmation',
                },
            });
            if (alreadyWaiting) {
                return res.json({
                    error: true,
                    message:
                        'Payment already submitted for this plan. Waiting for admin confirmation.',
                    invoice: alreadyWaiting,
                });
            }

            const stamp = tenantStamp(req);
            const billingCurrency = normalizeCurrency(plan.currency, 'ETB');
            const periodStart = new Date();
            const periodEnd = addMonths(periodStart, 1);

            let subscription = await getPendingSubscription(req.user.id);
            if (subscription) {
                subscription.plan_id = plan.id;
                subscription.status = 'pending';
                subscription.currency = billingCurrency;
                subscription.custom_price_cents = null;
                subscription.started_at = null;
                subscription.expires_at = null;
                await subscription.save();
            } else {
                subscription = await LandlordSubscription.create({
                    landlord_user_id: req.user.id,
                    plan_id: plan.id,
                    status: 'pending',
                    currency: billingCurrency,
                    custom_price_cents: null,
                    ...stamp,
                });
            }

            const invoice = await SubscriptionBilling.create({
                invoice_number: generateInvoiceNumber(),
                landlord_user_id: req.user.id,
                subscription_id: subscription.id,
                plan_id: plan.id,
                amount_cents: plan.price_cents,
                currency: billingCurrency,
                status: 'awaiting_confirmation',
                payment_method,
                payment_reference: payment_reference || null,
                notes: notes || null,
                period_start: periodStart,
                period_end: periodEnd,
                submitted_at: new Date(),
                ...stamp,
            });

            // Cancel leftover draft invoices that were never paid
            await SubscriptionBilling.update(
                { status: 'cancelled' },
                {
                    where: {
                        landlord_user_id: req.user.id,
                        status: 'pending_payment',
                        id: { [Op.ne]: invoice.id },
                    },
                }
            );

            const fresh = await SubscriptionBilling.findByPk(invoice.id, {
                include: [
                    { model: SubscriptionPlan, as: 'BillingPlan' },
                    { model: LandlordSubscription, as: 'BillingSubscription' },
                ],
            });

            await notifyAdmins({
                fromUserId: req.user.id,
                type: 'billing_pending',
                permissions: NOTIFY.billing,
                message: `Landlord submitted payment for plan "${plan.name}" (${invoice.invoice_number}). Confirm to activate.`,
                link: '/subscriptions',
                io: req.app.locals.io,
            });

            res.json({
                message:
                    'Payment submitted and plan subscribed. An administrator will confirm payment and activate your subscription.',
                invoice: fresh,
            });
        } catch (e) {
            res.json({ error: true, message: e?.message || 'Something went wrong' });
        }
    }
);

route.get('/billing', verifyRoles(Roles?.subscription_adminRoles), async (req, res) => {
    try {
        const where = {};
        if (!req?.tenant?.isSuperAdmin) {
            where.record_client_id = req?.tenant?.clientId;
        }

        const invoices = await SubscriptionBilling.findAll({
            where,
            include: [
                { model: SubscriptionPlan, as: 'BillingPlan' },
                { model: LandlordSubscription, as: 'BillingSubscription' },
                {
                    model: User,
                    as: 'BillingLandlord',
                    attributes: ['id', 'first_name', 'last_name', 'email', 'username'],
                },
            ],
            order: [['id', 'DESC']],
        });
        res.json(invoices);
    } catch (e) {
        res.json({ error: true, message: e?.message || 'Something went wrong' });
    }
});

route.put('/billing/:id', verifyRoles(Roles?.subscription_adminRoles), async (req, res) => {
    try {
        const invoice = await SubscriptionBilling.findByPk(Number(req.params.id), {
            include: [
                { model: SubscriptionPlan, as: 'BillingPlan' },
                { model: LandlordSubscription, as: 'BillingSubscription' },
            ],
        });
        if (!invoice) {
            return res.json({ error: true, message: 'Invoice not found' });
        }
        if (!assertTenantAccess(req, invoice)) {
            return res.json({ error: true, message: 'Not authorized for this invoice' });
        }

        const { status, notes, activate = true } = req.body || {};
        if (status) {
            if (!BILLING_STATUSES.includes(status)) {
                return res.json({ error: true, message: 'Invalid billing status' });
            }
            invoice.status = status;
            if (status === 'paid') {
                invoice.paid_at = new Date();
                invoice.confirmed_by = req.user.id;
            }
        }
        if (notes !== undefined) invoice.notes = notes;
        await invoice.save();

        if (invoice.status === 'paid' && activate !== false) {
            let subscription = invoice.subscription_id
                ? await LandlordSubscription.findByPk(invoice.subscription_id)
                : null;

            // Safety: if invoice was paid without a linked subscription, create one
            if (!subscription) {
                const plan = await SubscriptionPlan.findByPk(invoice.plan_id);
                if (plan) {
                    subscription = await LandlordSubscription.create({
                        landlord_user_id: invoice.landlord_user_id,
                        plan_id: plan.id,
                        status: 'pending',
                        currency: normalizeCurrency(invoice.currency, plan.currency),
                        custom_price_cents: null,
                        record_client_id: invoice.record_client_id,
                        record_company_id: invoice.record_company_id,
                    });
                    invoice.subscription_id = subscription.id;
                    await invoice.save();
                }
            }

            if (subscription) {
                await activateSubscription(subscription, {
                    expiresAt: invoice.period_end || addMonths(new Date(), 1),
                });
                await notifyUser({
                    toUserId: invoice.landlord_user_id,
                    fromUserId: req.user.id,
                    type: 'subscription_activated',
                    message:
                        'Your subscription payment was confirmed and your plan is now active.',
                    link: '/subscription',
                    io: req.app.locals.io,
                });
            }
        }

        const fresh = await SubscriptionBilling.findByPk(invoice.id, {
            include: [
                { model: SubscriptionPlan, as: 'BillingPlan' },
                { model: LandlordSubscription, as: 'BillingSubscription' },
                {
                    model: User,
                    as: 'BillingLandlord',
                    attributes: ['id', 'first_name', 'last_name', 'email', 'username'],
                },
            ],
        });

        res.json({
            message:
                invoice.status === 'paid'
                    ? 'Payment confirmed and subscription activated'
                    : 'Billing updated',
            invoice: fresh,
        });
    } catch (e) {
        res.json({ error: true, message: e?.message || 'Something went wrong' });
    }
});

// ——— Landlord subscription summary ———

route.get('/me', verifyRoles(Roles?.subscription_viewRoles), async (req, res) => {
    try {
        const [active, pending, current, expired] = await Promise.all([
            getActiveSubscription(req.user.id),
            getPendingSubscription(req.user.id),
            countLandlordProperties(req.user.id),
            getExpiredSubscription(req.user.id),
        ]);
        res.json(buildUsagePayload(active, current, pending, active ? null : expired));
    } catch (e) {
        res.json({ error: true, message: e?.message || 'Something went wrong' });
    }
});

route.get('/', verifyRoles(Roles?.subscription_adminRoles), async (req, res) => {
    try {
        const where = {};
        if (!req?.tenant?.isSuperAdmin) {
            where.record_client_id = req?.tenant?.clientId;
        }

        const subscriptions = await LandlordSubscription.findAll({
            where,
            include: [
                { model: SubscriptionPlan, as: 'SubscriptionPlan' },
                {
                    model: User,
                    as: 'SubscriptionLandlord',
                    attributes: ['id', 'first_name', 'last_name', 'email', 'username'],
                },
            ],
            order: [['id', 'DESC']],
        });
        res.json(subscriptions);
    } catch (e) {
        res.json({ error: true, message: e?.message || 'Something went wrong' });
    }
});

route.put('/:id', verifyRoles(Roles?.subscription_adminRoles), async (req, res) => {
    try {
        const id = Number(req.params.id);
        const subscription = await LandlordSubscription.findByPk(id, {
            include: [{ model: SubscriptionPlan, as: 'SubscriptionPlan' }],
        });
        if (!subscription) {
            return res.json({ error: true, message: 'Subscription not found' });
        }
        if (!assertTenantAccess(req, subscription)) {
            return res.json({ error: true, message: 'Not authorized for this subscription' });
        }

        const {
            status,
            plan_id,
            plan_code,
            custom_price_cents,
            currency,
            notes,
            expires_at,
        } = req.body || {};

        let plan = subscription.SubscriptionPlan;
        if (plan_id || plan_code) {
            plan = await SubscriptionPlan.findOne({
                where: plan_id
                    ? { id: plan_id, is_active: true }
                    : { code: plan_code, is_active: true },
            });
            if (!plan) {
                return res.json({ error: true, message: 'Plan not found' });
            }
            const changeCheck = await assertPlanChangeAllowed(
                subscription.landlord_user_id,
                plan
            );
            if (!changeCheck.allowed) {
                return res.json({ error: true, message: changeCheck.message });
            }
            subscription.plan_id = plan.id;
        }

        if (status) {
            const allowed = ['pending', 'active', 'cancelled', 'trialing'];
            if (!allowed.includes(status)) {
                return res.json({ error: true, message: 'Invalid status' });
            }
            if (status === 'active' || status === 'trialing') {
                subscription.status = status;
                if (!subscription.started_at) subscription.started_at = new Date();
                await LandlordSubscription.update(
                    { status: 'cancelled' },
                    {
                        where: {
                            landlord_user_id: subscription.landlord_user_id,
                            id: { [Op.ne]: subscription.id },
                            status: { [Op.in]: ['active', 'trialing'] },
                        },
                    }
                );
            } else {
                subscription.status = status;
            }
        }

        if (custom_price_cents !== undefined) {
            subscription.custom_price_cents =
                custom_price_cents === null || custom_price_cents === ''
                    ? null
                    : Number(custom_price_cents);
        }

        // Admin-only currency on subscription (plan currency is source for self-serve)
        if (currency !== undefined) {
            subscription.currency = normalizeCurrency(
                currency,
                plan?.currency || subscription.currency
            );
        }

        if (notes !== undefined) subscription.notes = notes;
        if (expires_at !== undefined) subscription.expires_at = expires_at || null;

        const becameActive =
            status === 'active' || status === 'trialing';

        await subscription.save();

        if (becameActive) {
            await notifyUser({
                toUserId: subscription.landlord_user_id,
                fromUserId: req.user.id,
                type: 'subscription_activated',
                message: `Your subscription is now ${status}.`,
                link: '/subscription',
                io: req.app.locals.io,
            });
        }

        const fresh = await LandlordSubscription.findByPk(subscription.id, {
            include: [
                { model: SubscriptionPlan, as: 'SubscriptionPlan' },
                {
                    model: User,
                    as: 'SubscriptionLandlord',
                    attributes: ['id', 'first_name', 'last_name', 'email', 'username'],
                },
            ],
        });

        res.json({
            message: 'Subscription updated',
            subscription: fresh,
        });
    } catch (e) {
        res.json({ error: true, message: e?.message || 'Something went wrong' });
    }
});

module.exports = route;
