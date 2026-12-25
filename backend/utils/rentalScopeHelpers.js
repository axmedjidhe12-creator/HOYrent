const canViewAllProperties = (req) => {
    const perms = req?.user?.permissions || [];
    return (
        req?.tenant?.isSuperAdmin ||
        perms.includes('Verify Properties') ||
        perms.includes('Manage Verifications') ||
        perms.includes('Manage Clients')
    );
};

const canViewAllLandlords = (req) => Boolean(req?.tenant?.isSuperAdmin);

const LANDLORD_REVIEW_PERMISSIONS = ['View Landlords', 'Verify Landlords', 'Manage Verifications'];

/** People who view or verify landlords see every landlord of their own client. */
const reviewsLandlords = (req) => {
    const perms = req?.user?.permissions || [];
    return LANDLORD_REVIEW_PERMISSIONS.some((permission) => perms.includes(permission));
};

const canReviewLandlord = (req, landlord) => {
    if (req?.tenant?.isSuperAdmin) return true;
    return (
        reviewsLandlords(req) &&
        req?.tenant?.clientId != null &&
        Number(landlord.record_client_id) === Number(req.tenant.clientId)
    );
};

/** Which landlord profiles the list shows: all, the client's, or only one's own. */
const landlordListWhere = (req) => {
    if (canViewAllLandlords(req)) return {};
    if (reviewsLandlords(req) && req?.tenant?.clientId != null) {
        return { record_client_id: req.tenant.clientId };
    }
    return { user_id: req.user.id };
};

const canManageAllRentalRequests = (req) => {
    const perms = req?.user?.permissions || [];
    return (
        req?.tenant?.isSuperAdmin ||
        perms.includes('Manage Rental Queue') ||
        perms.includes('Manage Verifications') ||
        perms.includes('Manage Clients')
    );
};

/** The "Own" permissions only ever reach the landlord's own homes and the requests for them. */
const LANDLORD_PERMISSIONS = [
    'Add Properties',
    'Edit Properties',
    'View Own Properties',
    'Edit Own Properties',
    'View Own Requests',
];

const isLandlordUser = (req) => {
    const perms = req?.user?.permissions || [];
    return LANDLORD_PERMISSIONS.some((permission) => perms.includes(permission));
};

const isTenantUser = (req) => {
    const perms = req?.user?.permissions || [];
    return perms.includes('Submit Rental Request');
};

module.exports = {
    canViewAllProperties,
    canViewAllLandlords,
    canReviewLandlord,
    landlordListWhere,
    canManageAllRentalRequests,
    isLandlordUser,
    isTenantUser,
};
