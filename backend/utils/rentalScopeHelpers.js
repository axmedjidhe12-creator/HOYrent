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

const canManageAllRentalRequests = (req) => {
    const perms = req?.user?.permissions || [];
    return (
        req?.tenant?.isSuperAdmin ||
        perms.includes('Manage Rental Queue') ||
        perms.includes('Manage Verifications') ||
        perms.includes('Manage Clients')
    );
};

const isLandlordUser = (req) => {
    const perms = req?.user?.permissions || [];
    return perms.includes('Add Properties') || perms.includes('Edit Properties');
};

const isTenantUser = (req) => {
    const perms = req?.user?.permissions || [];
    return perms.includes('Submit Rental Request');
};

module.exports = {
    canViewAllProperties,
    canViewAllLandlords,
    canManageAllRentalRequests,
    isLandlordUser,
    isTenantUser,
};
