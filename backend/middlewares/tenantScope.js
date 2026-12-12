const tenantScope = (req, res, next) => {
    const permissions = req?.user?.permissions ?? [];
    const isSuperAdmin = permissions.includes('Manage Clients');

    req.tenant = {
        clientId: req?.user?.client ?? null,
        companyId: req?.user?.company ?? null,
        isSuperAdmin,
    };

    next();
};

module.exports = tenantScope;
