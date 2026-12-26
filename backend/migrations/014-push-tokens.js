const PushToken = require('../models/PushToken');

// The phones that get push notifications (see utils/pushNotifications.js).
// Safe to run again: the table is only created when it is missing.
const pushTokensMigration = async () => {
    await PushToken.sync();
};

module.exports = pushTokensMigration;
