// Run after publishing an app update (eas update): tells every phone of that runtime that a new
// version is ready, as a notification that arrives while the app is closed. Opening the app
// brings the version in.
//   node scripts/announce-update.js          runtime = the version in mobile/app.json
//   node scripts/announce-update.js 1.1.3    a given runtime
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env'), quiet: true });

const db = require('../database');
const { announceUpdate } = require('../utils/pushNotifications');

// The app's runtime policy is "appVersion": its runtime is the version in app.json.
const appVersion = () => require('../../mobile/app.json').expo.version;

(async () => {
  let failed = false;
  try {
    const runtime = process.argv[2] || appVersion();
    const phones = await announceUpdate({ runtime });
    console.log(`Update news sent to ${phones} phone(s) on runtime ${runtime}.`);
  } catch (err) {
    failed = true;
    console.error('Update news not sent:', err?.cause?.code || err?.message || err);
  } finally {
    await db.close().catch(() => {});
  }
  process.exit(failed ? 1 : 0);
})();
