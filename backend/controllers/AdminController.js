const express = require('express');
const route = express.Router();
const { Op } = require('sequelize');
const LandlordProfile = require('../models/LandlordProfile');
const Property = require('../models/Property');
const RentalRequest = require('../models/RentalRequest');
const VerificationLog = require('../models/VerificationLog');
const User = require('../models/User');
const verifyRoles = require('../middlewares/verifyRoles');
const Roles = require('../roles');
const { buildAdminFinance } = require('../utils/dashboardHelpers');

function buildActivitySeries(logs, days = 90) {
    const byDate = new Map();
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    for (let i = days - 1; i >= 0; i -= 1) {
        const day = new Date(today);
        day.setDate(today.getDate() - i);
        const key = day.toISOString().slice(0, 10);
        byDate.set(key, { date: key, landlords: 0, properties: 0 });
    }

    for (const log of logs) {
        const created = log.createdAt ? new Date(log.createdAt) : null;
        if (!created || Number.isNaN(created.getTime())) continue;
        const key = created.toISOString().slice(0, 10);
        const bucket = byDate.get(key);
        if (!bucket) continue;
        if (log.entity_type === 'landlord') bucket.landlords += 1;
        if (log.entity_type === 'property') bucket.properties += 1;
    }

    return Array.from(byDate.values());
}

route.get('/dashboard', verifyRoles(Roles?.admin_dashboardRoles), async (req, res) => {
    try {
        const clientFilter = req?.tenant?.isSuperAdmin
            ? {}
            : { record_client_id: req?.tenant?.clientId };

        const activitySince = new Date();
        activitySince.setDate(activitySince.getDate() - 90);
        activitySince.setHours(0, 0, 0, 0);

        const [
            landlordsPending,
            landlordsVerified,
            propertiesPending,
            propertiesActive,
            propertiesRented,
            activeQueue,
            totalUsers,
            activityLogs,
            finance,
        ] = await Promise.all([
            LandlordProfile.count({ where: { ...clientFilter, verification_status: 'pending' } }),
            LandlordProfile.count({ where: { ...clientFilter, verification_status: 'verified' } }),
            Property.count({ where: { ...clientFilter, status: 'pending_verification' } }),
            Property.count({ where: { ...clientFilter, status: 'active', is_verified: true } }),
            Property.count({ where: { ...clientFilter, status: 'rented' } }),
            RentalRequest.count({
                where: {
                    ...clientFilter,
                    status: { [Op.in]: ['pending', 'under_review'] },
                },
            }),
            User.count({
                where: req?.tenant?.isSuperAdmin
                    ? {}
                    : { record_client_id: req?.tenant?.clientId },
            }),
            VerificationLog.findAll({
                where: {
                    ...clientFilter,
                    createdAt: { [Op.gte]: activitySince },
                },
                attributes: ['entity_type', 'createdAt'],
                raw: true,
            }),
            buildAdminFinance(clientFilter),
        ]);

        res.json({
            landlords: { pending: landlordsPending, verified: landlordsVerified },
            properties: {
                pending: propertiesPending,
                active: propertiesActive,
                rented: propertiesRented,
            },
            queue: { active: activeQueue },
            users: { total: totalUsers },
            activity: buildActivitySeries(activityLogs, 90),
            finance,
        });
    } catch (e) {
        res.json({ error: true, message: e?.message || 'Something went wrong' });
    }
});

route.get('/verifications', verifyRoles(Roles?.admin_verificationRoles), async (req, res) => {
    try {
        const where = {};
        if (!req?.tenant?.isSuperAdmin) {
            where.record_client_id = req?.tenant?.clientId;
        }
        if (req.query.entity_type) where.entity_type = req.query.entity_type;
        if (req.query.entity_id) where.entity_id = req.query.entity_id;

        const logs = await VerificationLog.findAll({
            where,
            include: [
                {
                    model: User,
                    as: 'PerformedByVerification',
                    attributes: ['id', 'first_name', 'last_name'],
                },
            ],
            order: [['id', 'DESC']],
            limit: Number(req.query.limit) || 100,
        });

        res.json(logs);
    } catch (e) {
        res.json({ error: true, message: e?.message || 'Something went wrong' });
    }
});

route.get('/pending', verifyRoles(Roles?.admin_verificationRoles), async (req, res) => {
    try {
        const clientFilter = req?.tenant?.isSuperAdmin
            ? {}
            : { record_client_id: req?.tenant?.clientId };

        const [landlords, properties] = await Promise.all([
            LandlordProfile.findAll({
                where: { ...clientFilter, verification_status: 'pending' },
                attributes: { exclude: ['id_document', 'ownership_document', 'authorization_document'] },
                include: [
                    {
                        model: User,
                        as: 'LandlordUser',
                        attributes: ['id', 'first_name', 'last_name', 'email', 'phone'],
                    },
                ],
                order: [['id', 'ASC']],
            }),
            Property.findAll({
                where: { ...clientFilter, status: 'pending_verification' },
                include: [
                    {
                        model: User,
                        as: 'PropertyLandlord',
                        attributes: ['id', 'first_name', 'last_name', 'email'],
                    },
                ],
                order: [['id', 'ASC']],
            }),
        ]);

        res.json({ landlords, properties });
    } catch (e) {
        res.json({ error: true, message: e?.message || 'Something went wrong' });
    }
});

module.exports = route;
