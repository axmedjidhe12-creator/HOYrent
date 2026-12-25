const express = require('express');
const route = express.Router();
const { Op } = require('sequelize');
const RentalRequest = require('../models/RentalRequest');
const Property = require('../models/Property');
const User = require('../models/User');
const verifyRoles = require('../middlewares/verifyRoles');
const Roles = require('../roles');
const {
    QUEUE_EXPIRY_HOURS,
    MAX_TENANT_QUEUE_ENTRIES,
    getNextQueuePosition,
    expireStaleRequests,
    countActiveTenantQueues,
    closeQueueForRented,
    withCover,
} = require('../utils/queueHelpers');
const {
    canManageAllRentalRequests,
    isLandlordUser,
} = require('../utils/rentalScopeHelpers');
const { notifyUser, notifyAdmins, NOTIFY } = require('../utils/notificationHelpers');

route.get('/', verifyRoles(Roles?.rental_request_findAllRoles), async (req, res) => {
    try {
        await expireStaleRequests();

        const where = { isRecordArchived: false };
        const canManageAll = canManageAllRentalRequests(req);
        const landlordUser = isLandlordUser(req);

        if (!canManageAll) {
            if (landlordUser) {
                // Landlord sees requests for their properties only.
            } else {
                where.tenant_id = req.user.id;
                where.hidden_by_tenant = false;
            }
        } else if (req.query.tenant_id) {
            where.tenant_id = req.query.tenant_id;
        }

        if (req.query.property_id) where.property_id = req.query.property_id;
        if (req.query.status) where.status = req.query.status;

        const propertyInclude = {
            model: Property,
            as: 'RequestProperty',
            attributes: ['id', 'title', 'city', 'price', 'status', 'landlord_id', 'images'],
        };

        if (!canManageAll && landlordUser) {
            propertyInclude.where = { landlord_id: req.user.id };
            propertyInclude.required = true;
        }

        const requests = await RentalRequest.findAll({
            where,
            include: [
                propertyInclude,
                {
                    model: User,
                    as: 'RequestTenant',
                    attributes: ['id', 'first_name', 'last_name', 'email', 'phone'],
                },
            ],
            order: [['queue_position', 'ASC'], ['id', 'ASC']],
        });

        res.json(requests.map(withCover(req)));
    } catch (e) {
        res.json({ error: true, message: e?.message || 'Something went wrong' });
    }
});

route.get('/:id', verifyRoles(Roles?.rental_request_findOneRoles), async (req, res) => {
    try {
        const request = await RentalRequest.findOne({
            where: { id: req.params.id },
            include: [
                {
                    model: Property,
                    as: 'RequestProperty',
                    attributes: ['id', 'title', 'city', 'price', 'status', 'landlord_id'],
                },
                {
                    model: User,
                    as: 'RequestTenant',
                    attributes: ['id', 'first_name', 'last_name', 'email', 'phone'],
                },
            ],
        });

        if (!request) {
            return res.json({ error: true, message: 'Rental request not found' });
        }

        const isTenant = request.tenant_id === req.user.id;
        const isLandlord = request?.RequestProperty?.landlord_id === req.user.id;
        // "View Rental Requests" is something every tenant has, so it does not open other people's.
        if (!isTenant && !isLandlord && !canManageAllRentalRequests(req)) {
            return res.json({ error: true, message: 'You are not authorized!' });
        }

        res.json(request);
    } catch (e) {
        res.json({ error: true, message: e?.message || 'Something went wrong' });
    }
});

route.post('/', verifyRoles(Roles?.rental_request_createRoles), async (req, res) => {
    try {
        const { _property_id, _message } = req.body;

        if (!_property_id) {
            return res.json({ error: true, message: 'Property id is required' });
        }

        const property = await Property.findOne({ where: { id: _property_id } });
        if (!property || !property.is_verified || property.status !== 'active') {
            return res.json({ error: true, message: 'Property is not available for rental requests' });
        }

        await expireStaleRequests(_property_id);

        const existing = await RentalRequest.findOne({
            where: {
                property_id: _property_id,
                tenant_id: req.user.id,
                status: { [Op.in]: ['pending', 'under_review'] },
            },
        });

        if (existing) {
            return res.json({ error: true, message: 'You already have an active request for this property' });
        }

        const activeQueues = await countActiveTenantQueues(req.user.id);
        if (activeQueues >= MAX_TENANT_QUEUE_ENTRIES) {
            return res.json({
                error: true,
                message: `You can only join up to ${MAX_TENANT_QUEUE_ENTRIES} property queues at a time`,
            });
        }

        const queue_position = await getNextQueuePosition(_property_id);
        const expires_at = new Date(Date.now() + QUEUE_EXPIRY_HOURS * 60 * 60 * 1000);

        const request = await RentalRequest.create({
            property_id: _property_id,
            tenant_id: req.user.id,
            queue_position,
            status: 'pending',
            message: _message || null,
            expires_at,
            added_by: req.user.id,
            updated_by: req.user.id,
            record_client_id: property.record_client_id,
            record_company_id: property.record_company_id,
        });

        await notifyUser({
            toUserId: property.landlord_id,
            fromUserId: req.user.id,
            type: 'queue_joined',
            message: `A tenant joined the rental queue for "${property.title}" (position #${queue_position}).`,
            link: '/rental-requests',
            io: req.app.locals.io,
        });

        await notifyAdmins({
            fromUserId: req.user.id,
            type: 'rental_request_pending',
            permissions: NOTIFY.rentalRequests,
            message: `New rental request for "${property.title}".`,
            link: '/rental-requests',
            io: req.app.locals.io,
            excludeIds: [property.landlord_id],
        });

        return res.json({
            message: 'Successfully joined rental queue',
            id: request.id,
            queue_position,
            expires_at,
        });
    } catch (e) {
        res.json({ error: true, message: e?.message || 'Something went wrong' });
    }
});

/** The tenant takes a finished request off their own list. One still in the queue is left or cancelled first. */
route.put('/hide', verifyRoles(Roles?.rental_request_saveRoles), async (req, res) => {
    try {
        const { id } = req.body || {};
        if (!id) {
            return res.json({ error: true, message: 'Id is required' });
        }

        const request = await RentalRequest.findOne({ where: { id, tenant_id: req.user.id } });
        if (!request) {
            return res.json({ error: true, message: 'Rental request not found' });
        }
        if (['pending', 'under_review'].includes(request.status)) {
            return res.json({ error: true, message: 'Leave the queue before removing this request' });
        }

        request.hidden_by_tenant = true;
        request.updated_by = req.user.id;
        await request.save();
        return res.json({ message: 'Removed from your list' });
    } catch (e) {
        res.json({ error: true, message: e?.message || 'Something went wrong' });
    }
});

route.put('/status', verifyRoles(Roles?.rental_request_saveRoles), async (req, res) => {
    try {
        const { id, _status, _review_notes } = req.body;

        if (!id) {
            return res.json({ error: true, message: 'Id is required' });
        }

        const allowed = ['under_review', 'accepted', 'rejected', 'cancelled'];
        if (!allowed.includes(_status)) {
            return res.json({ error: true, message: 'Invalid status' });
        }

        const request = await RentalRequest.findOne({
            where: { id },
            include: [{ model: Property, as: 'RequestProperty' }],
        });

        if (!request) {
            return res.json({ error: true, message: 'Rental request not found' });
        }

        const isTenant = request.tenant_id === req.user.id;
        const isLandlord = request?.RequestProperty?.landlord_id === req.user.id;
        const perms = req?.user?.permissions || [];
        const canManage =
            req?.tenant?.isSuperAdmin || perms.includes('Manage Rental Queue');

        if (_status === 'cancelled') {
            if (!isTenant && !canManage) {
                return res.json({ error: true, message: 'You are not authorized!' });
            }
        } else if (!isLandlord && !canManage) {
            return res.json({ error: true, message: 'You are not authorized!' });
        }

        request.status = _status;
        request.review_notes = _review_notes || request.review_notes;
        request.reviewed_by = req.user.id;
        request.reviewed_at = new Date();
        request.updated_by = req.user.id;

        if (_status === 'accepted') {
            request.reserved_at = new Date();
            if (request.RequestProperty) {
                request.RequestProperty.status = 'rented';
                request.RequestProperty.is_available = false;
                request.RequestProperty.updated_by = req.user.id;
                await request.RequestProperty.save();
            }
        }

        await request.save();

        if (_status === 'accepted' && request.RequestProperty) {
            await closeQueueForRented(request.RequestProperty, {
                keepId: request.id,
                actorId: req.user.id,
                io: req.app.locals.io,
            });
        }

        const propertyTitle = request.RequestProperty?.title || 'a property';
        if (_status === 'accepted' || _status === 'rejected') {
            await notifyUser({
                toUserId: request.tenant_id,
                fromUserId: req.user.id,
                type:
                    _status === 'accepted'
                        ? 'rental_request_accepted'
                        : 'rental_request_rejected',
                message:
                    _status === 'accepted'
                        ? `Your rental request for "${propertyTitle}" was accepted.`
                        : `Your rental request for "${propertyTitle}" was rejected.`,
                link: '/rental-requests',
                io: req.app.locals.io,
            });
        } else if (_status === 'under_review') {
            await notifyUser({
                toUserId: request.tenant_id,
                fromUserId: req.user.id,
                type: 'rental_request_review',
                message: `Your rental request for "${propertyTitle}" is under review.`,
                link: '/rental-requests',
                io: req.app.locals.io,
            });
        } else if (_status === 'cancelled' && !isTenant) {
            await notifyUser({
                toUserId: request.tenant_id,
                fromUserId: req.user.id,
                type: 'rental_request_cancelled',
                message: `Your rental request for "${propertyTitle}" was cancelled.`,
                link: '/rental-requests',
                io: req.app.locals.io,
            });
        }

        return res.json({ message: 'Successfully Updated' });
    } catch (e) {
        res.json({ error: true, message: e?.message || 'Something went wrong' });
    }
});

module.exports = route;
