const { Op } = require('sequelize');
const RentalRequest = require('../models/RentalRequest');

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

const countActiveTenantQueues = async (tenantId) => {
    return RentalRequest.count({
        where: {
            tenant_id: tenantId,
            status: { [Op.in]: ACTIVE_TENANT_QUEUE_STATUSES },
            isRecordArchived: false,
        },
    });
};

module.exports = {
    QUEUE_EXPIRY_HOURS,
    MAX_TENANT_QUEUE_ENTRIES,
    ACTIVE_TENANT_QUEUE_STATUSES,
    getNextQueuePosition,
    expireStaleRequests,
    countActiveTenantQueues,
};
