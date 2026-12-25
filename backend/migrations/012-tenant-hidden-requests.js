const { ensureColumn } = require('./helpers/permissionSql');

// A tenant can take a finished request off their own list. The landlord and the staff still see it.
// Safe to run again: the column is only added when it is missing.
const tenantHiddenRequestsMigration = async () => {
    await ensureColumn('RentalRequests', 'hidden_by_tenant', 'TINYINT(1) NOT NULL DEFAULT 0');
};

module.exports = tenantHiddenRequestsMigration;
