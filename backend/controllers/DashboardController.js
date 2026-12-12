const express = require('express');
const route = express.Router();
const verifyRoles = require('../middlewares/verifyRoles');
const {
  buildAdminFinance,
  buildLandlordFinance,
  buildTenantFinance,
} = require('../utils/dashboardHelpers');
const LandlordProfile = require('../models/LandlordProfile');

const OVERVIEW_ROLES = [
  'Public Access',
  'View Admin Dashboard',
  'Manage Verifications',
  'Manage Clients',
  'View Profile',
];

function isAdminViewer(req) {
  if (req?.tenant?.isSuperAdmin) return true;
  const perms = req?.user?.permissions || [];
  return (
    perms.includes('View Admin Dashboard') ||
    perms.includes('Manage Verifications') ||
    perms.includes('Manage Clients')
  );
}

async function resolveScope(req) {
  if (isAdminViewer(req)) return 'admin';

  const perms = req?.user?.permissions || [];
  if (
    perms.includes('Add Properties') ||
    perms.includes('Edit Properties') ||
    perms.includes('Edit Landlord Profile')
  ) {
    return 'landlord';
  }

  // Landlords may only have profile edit until verified — check profile existence
  const profile = await LandlordProfile.findOne({
    where: { user_id: req.user.id },
    attributes: ['id'],
  });
  if (profile) return 'landlord';

  if (perms.includes('Submit Rental Request') || perms.includes('View Verified Properties')) {
    return 'tenant';
  }

  return 'user';
}

/**
 * Role-aware financial + operational overview for the main dashboard.
 */
route.get('/overview', verifyRoles(OVERVIEW_ROLES), async (req, res) => {
  try {
    const scope = await resolveScope(req);

    if (scope === 'admin') {
      const clientFilter = req?.tenant?.isSuperAdmin
        ? {}
        : { record_client_id: req?.tenant?.clientId };
      const finance = await buildAdminFinance(clientFilter);
      return res.json({
        scope: 'admin',
        finance,
      });
    }

    if (scope === 'landlord') {
      const finance = await buildLandlordFinance(req.user.id);
      return res.json({
        scope: 'landlord',
        finance,
      });
    }

    if (scope === 'tenant') {
      const finance = await buildTenantFinance(req.user.id);
      return res.json({
        scope: 'tenant',
        finance,
      });
    }

    return res.json({
      scope: 'user',
      finance: null,
    });
  } catch (e) {
    console.error('GET /api/dashboard/overview failed:', e?.message || e);
    return res.json({ error: true, message: e?.message || 'Something went wrong' });
  }
});

module.exports = route;
