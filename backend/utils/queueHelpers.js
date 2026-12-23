const { Op } = require('sequelize');
const RentalRequest = require('../models/RentalRequest');
const { notifyUser } = require('./notificationHelpers');
const { resolveMediaUrl } = require('./r2Storage');

const QUEUE_EXPIRY_HOURS = 72;
const MAX_TENANT_QUEUE_ENTRIES = 5;
const ACTIVE_TENANT_QUEUE_STATUSES = ['pending', 'under_review'];

const getNextQueuePosition = async (propertyId) => {
    const last = await RentalRequest.findOne({
        where: {
            property_id: propertyId,
            status: { [Op.in]: ['pending', 'under_review', 'accepted'] },
        },
        order: [['queue_position', 'DESC']],
    });
    return (last?.queue_position || 0) + 1;
};

const expireStaleRequests = async (propertyId = null) => {
    const where = {
        status: { [Op.in]: ['pending', 'under_review'] },
        expires_at: { [Op.lt]: new Date() },
    };
    if (propertyId) where.property_id = propertyId;

    await RentalRequest.update(
        { status: 'expired' },
        { where }
    );
};

// A rented home takes no more applicants: close the places still waiting and tell those people.
const closeQueueForRented = async (property, { keepId = null, actorId = null, io = null } = {}) => {
    const where = { property_id: property.id, status: { [Op.in]: ACTIVE_TENANT_QUEUE_STATUSES } };
    if (keepId) where.id = { [Op.ne]: keepId };

    for (const entry of await RentalRequest.findAll({ where })) {
        entry.status = 'cancelled';
        entry.updated_by = actorId;
        await entry.save();
        await notifyUser({
            toUserId: entry.tenant_id,
            fromUserId: actorId,
            type: 'property_rented',
            message: `"${property.title}" has been rented, so your place in its queue is closed.`,
            link: '/rental-requests',
            io,
        });
    }
};

const countActiveTenantQueues = async (tenantId) => {
    return RentalRequest.count({
        where: {
            tenant_id: tenantId,
            status: { [Op.in]: ACTIVE_TENANT_QUEUE_STATUSES },
            isRecordArchived: false,
        },
    });
};

/** The first picture of a home as a link; a home keeps its pictures as JSON text. */
const coverOf = (images, req) => {
    let list = images;
    if (typeof list === 'string') {
        try {
            list = JSON.parse(list);
        } catch {
            return null;
        }
    }
    const first = Array.isArray(list) ? list[0] : null;
    return first?.filepath ? resolveMediaUrl(first.filepath, req) : null;
};

/** For `.map`: an entry as plain data, its home carrying a `cover` picture. Nothing else changes. */
const withCover = (req) => (entry) => {
    const data = entry.toJSON();
    if (data.RequestProperty) data.RequestProperty.cover = coverOf(data.RequestProperty.images, req);
    return data;
};

module.exports = {
    withCover,
    QUEUE_EXPIRY_HOURS,
    MAX_TENANT_QUEUE_ENTRIES,
    ACTIVE_TENANT_QUEUE_STATUSES,
    getNextQueuePosition,
    expireStaleRequests,
    countActiveTenantQueues,
    closeQueueForRented,
};
