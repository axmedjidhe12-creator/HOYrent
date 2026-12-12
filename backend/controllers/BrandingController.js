const express = require('express');
const route = express.Router();
const BrandingSettings = require('../models/BrandingSettings');
const verifyRoles = require('../middlewares/verifyRoles');
const Roles = require('../roles');
const {
  mergeWithDefaults,
  resolveClientId,
  getBrandingForClient,
} = require('../utils/brandingHelpers');

route.get('/', async (req, res) => {
  try {
    const clientId = resolveClientId(req.query.client_id);
    const branding = await getBrandingForClient(clientId);
    return res.json(branding);
  } catch (e) {
    return res.json({ error: true, message: e?.message || 'Something went wrong' });
  }
});

const authenticatedRoute = express.Router();

// Any authenticated user can READ branding for their client (UI theme).
// Saving remains Preferences-only.
authenticatedRoute.get('/', async (req, res) => {
  try {
    const clientId = resolveClientId(
      req?.tenant?.clientId ?? req?.user?.client
    );
    const branding = await getBrandingForClient(clientId);
    return res.json(branding);
  } catch (e) {
    return res.json({ error: true, message: e?.message || 'Something went wrong' });
  }
});

authenticatedRoute.put('/', verifyRoles(Roles?.branding_saveRoles), async (req, res) => {
  try {
    const clientId = resolveClientId(
      req?.tenant?.clientId ?? req?.user?.client
    );
    const branding = mergeWithDefaults(req.body);

    const existing = await BrandingSettings.findOne({
      where: { record_client_id: clientId },
    });

    if (existing) {
      existing.settings_json = JSON.stringify(branding);
      existing.updated_by = req.user.id;
      await existing.save();
    } else {
      await BrandingSettings.create({
        settings_json: JSON.stringify(branding),
        record_client_id: clientId,
        added_by: req.user.id,
        updated_by: req.user.id,
      });
    }

    return res.json({ message: 'Successfully Updated', branding });
  } catch (e) {
    return res.json({ error: true, message: e?.message || 'Something went wrong' });
  }
});

module.exports = authenticatedRoute;
module.exports.publicRoute = route;
