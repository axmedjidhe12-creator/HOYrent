const express = require('express');
const route = express.Router();
const { Op } = require('sequelize');
const RentalRequest = require('../models/RentalRequest');
const Property = require('../models/Property');
const User = require('../models/User');
const verifyRoles = require('../middlewares/verifyRoles');
const Roles = require('../roles');
const { expireStaleRequests, MAX_TENANT_QUEUE_ENTRIES, ACTIVE_TENANT_QUEUE_STATUSES, withCover } = require('../utils/queueHelpers');

route.get('/my', verifyRoles(Roles?.queue_myRoles), async (req, res) => {
    try {
        await expireStaleRequests();

        const queue = await RentalRequest.findAll({
            where: {
                tenant_id: req.user.id,
                status: { [Op.in]: ACTIVE_TENANT_QUEUE_STATUSES },
                isRecordArchived: false,
            },
            include: [
                {
                    model: Property,
                    as: 'RequestProperty',
                    attributes: ['id', 'title', 'city', 'price', 'currency', 'status', 'is_available', 'images'],
                },
            ],
            order: [['queue_position', 'ASC'], ['id', 'ASC']],
        });

        res.json({
            total: queue.length,
            max: MAX_TENANT_QUEUE_ENTRIES,
            queue: queue.map(withCover(req)),
        });
    } catch (e) {
        res.json({ error: true, message: e?.message || 'Something went wrong' });
    }
});

route.get('/user/:userId', verifyRoles(Roles?.queue_userRoles), async (req, res) => {
    try {
        if (!req?.tenant?.isSuperAdmin) {
            return res.json({ error: true, message: 'You are not authorized!' });
        }

        await expireStaleRequests();

        const queue = await RentalRequest.findAll({
            where: {
                tenant_id: req.params.userId,
                status: { [Op.in]: ACTIVE_TENANT_QUEUE_STATUSES },
                isRecordArchived: false,
            },
            include: [
                {
                    model: Property,
                    as: 'RequestProperty',
                    attributes: ['id', 'title', 'city', 'price', 'currency', 'status', 'is_available'],
                },
                {
                    model: User,
                    as: 'RequestTenant',
                    attributes: ['id', 'first_name', 'last_name', 'email', 'phone'],
                },
            ],
            order: [['queue_position', 'ASC'], ['id', 'ASC']],
        });

        res.json({
            tenant_id: Number(req.params.userId),
            total: queue.length,
            max: MAX_TENANT_QUEUE_ENTRIES,
            queue,
        });
    } catch (e) {
        res.json({ error: true, message: e?.message || 'Something went wrong' });
    }
});

route.get('/property/:propertyId', verifyRoles(Roles?.queue_findRoles), async (req, res) => {
    try {
        const propertyId = req.params.propertyId;
        await expireStaleRequests(propertyId);

        const property = await Property.findOne({ where: { id: propertyId } });
        if (!property) {
            return res.json({ error: true, message: 'Property not found' });
        }

        const perms = req?.user?.permissions || [];
        const canView =
            req?.tenant?.isSuperAdmin ||
            property.landlord_id === req.user.id ||
            perms.includes('Manage Rental Queue') ||
            (perms.includes('View Queue') && perms.includes('View Properties'));

        if (!canView) {
            return res.json({ error: true, message: 'You are not authorized!' });
        }

        const queue = await RentalRequest.findAll({
            where: {
                property_id: propertyId,
                status: { [Op.in]: ['pending', 'under_review'] },
                isRecordArchived: false,
            },
            include: [
                {
                    model: User,
                    as: 'RequestTenant',
                    attributes: ['id', 'first_name', 'last_name', 'email', 'phone'],
                },
            ],
            order: [['queue_position', 'ASC']],
        });

        res.json({
            property_id: Number(propertyId),
            total: queue.length,
            queue,
        });
    } catch (e) {
        res.json({ error: true, message: e?.message || 'Something went wrong' });
    }
});

route.get('/my-position/:propertyId', verifyRoles(Roles?.queue_positionRoles), async (req, res) => {
    try {
        const propertyId = req.params.propertyId;
        await expireStaleRequests(propertyId);

        const request = await RentalRequest.findOne({
            where: {
                property_id: propertyId,
                tenant_id: req.user.id,
                status: { [Op.in]: ACTIVE_TENANT_QUEUE_STATUSES },
            },
        });

        if (!request) {
            return res.json({ error: true, message: 'You are not in this property queue' });
        }

        const ahead = await RentalRequest.count({
            where: {
                property_id: propertyId,
                status: { [Op.in]: ['pending', 'under_review'] },
                queue_position: { [Op.lt]: request.queue_position },
            },
        });

        res.json({
            request_id: request.id,
            property_id: Number(propertyId),
            queue_position: request.queue_position,
            people_ahead: ahead,
            status: request.status,
            expires_at: request.expires_at,
        });
    } catch (e) {
        res.json({ error: true, message: e?.message || 'Something went wrong' });
    }
});

route.post('/leave', verifyRoles(Roles?.queue_leaveRoles), async (req, res) => {
    try {
        const { id, _property_id } = req.body;

        const where = {
            tenant_id: req.user.id,
            status: { [Op.in]: ['pending', 'under_review'] },
        };

        if (id) where.id = id;
        else if (_property_id) where.property_id = _property_id;
        else {
            return res.json({ error: true, message: 'Id or property id is required' });
        }

        const request = await RentalRequest.findOne({ where });
        if (!request) {
            return res.json({ error: true, message: 'Active queue entry not found' });
        }

        request.status = 'cancelled';
        request.updated_by = req.user.id;
        await request.save();

        return res.json({ message: 'Successfully left the queue' });
    } catch (e) {
        res.json({ error: true, message: e?.message || 'Something went wrong' });
    }
});

route.post('/expire', verifyRoles(Roles?.queue_manageRoles), async (req, res) => {
    try {
        const propertyId = req.body._property_id || null;
        await expireStaleRequests(propertyId);
        return res.json({ message: 'Expired queue entries processed' });
    } catch (e) {
        res.json({ error: true, message: e?.message || 'Something went wrong' });
    }
});

module.exports = route;
