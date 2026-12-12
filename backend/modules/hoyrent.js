const User = require('../models/User');
const LandlordProfile = require('../models/LandlordProfile');
const Property = require('../models/Property');
const RentalRequest = require('../models/RentalRequest');
const VerificationLog = require('../models/VerificationLog');
const SubscriptionPlan = require('../models/SubscriptionPlan');
const LandlordSubscription = require('../models/LandlordSubscription');
const SubscriptionBilling = require('../models/SubscriptionBilling');

const landlordControllers = require('../controllers/LandlordController');
const propertyControllers = require('../controllers/PropertyController');
const rentalRequestControllers = require('../controllers/RentalRequestController');
const queueControllers = require('../controllers/QueueController');
const adminControllers = require('../controllers/AdminController');
const subscriptionControllers = require('../controllers/SubscriptionController');
const dashboardControllers = require('../controllers/DashboardController');


const associate = () => {
    User.hasOne(LandlordProfile, {
        foreignKey: 'user_id',
        as: 'LandlordProfile',
    });
    LandlordProfile.belongsTo(User, {
        foreignKey: 'user_id',
        as: 'LandlordUser',
    });

    User.hasMany(LandlordProfile, {
        foreignKey: 'verified_by',
        as: 'VerifiedLandlords',
    });
    LandlordProfile.belongsTo(User, {
        foreignKey: 'verified_by',
        as: 'VerifiedByLandlord',
    });

    User.hasMany(LandlordProfile, {
        foreignKey: 'added_by',
        as: 'AddedByLandlord',
    });
    LandlordProfile.belongsTo(User, {
        foreignKey: 'added_by',
        as: 'AddedByLandlord',
    });

    User.hasMany(LandlordProfile, {
        foreignKey: 'updated_by',
        as: 'UpdatedByLandlord',
    });
    LandlordProfile.belongsTo(User, {
        foreignKey: 'updated_by',
        as: 'UpdatedByLandlord',
    });

    User.hasMany(Property, {
        foreignKey: 'landlord_id',
        as: 'LandlordProperties',
    });
    Property.belongsTo(User, {
        foreignKey: 'landlord_id',
        as: 'PropertyLandlord',
    });

    User.hasMany(Property, {
        foreignKey: 'verified_by',
        as: 'VerifiedProperties',
    });
    Property.belongsTo(User, {
        foreignKey: 'verified_by',
        as: 'VerifiedByProperty',
    });

    User.hasMany(Property, {
        foreignKey: 'added_by',
        as: 'AddedByProperty',
    });
    Property.belongsTo(User, {
        foreignKey: 'added_by',
        as: 'AddedByProperty',
    });

    User.hasMany(Property, {
        foreignKey: 'updated_by',
        as: 'UpdatedByProperty',
    });
    Property.belongsTo(User, {
        foreignKey: 'updated_by',
        as: 'UpdatedByProperty',
    });

    Property.hasMany(RentalRequest, {
        foreignKey: 'property_id',
        as: 'PropertyRequests',
    });
    RentalRequest.belongsTo(Property, {
        foreignKey: 'property_id',
        as: 'RequestProperty',
    });

    User.hasMany(RentalRequest, {
        foreignKey: 'tenant_id',
        as: 'TenantRequests',
    });
    RentalRequest.belongsTo(User, {
        foreignKey: 'tenant_id',
        as: 'RequestTenant',
    });

    User.hasMany(RentalRequest, {
        foreignKey: 'reviewed_by',
        as: 'ReviewedRequests',
    });
    RentalRequest.belongsTo(User, {
        foreignKey: 'reviewed_by',
        as: 'ReviewedByRequest',
    });

    User.hasMany(RentalRequest, {
        foreignKey: 'added_by',
        as: 'AddedByRequest',
    });
    RentalRequest.belongsTo(User, {
        foreignKey: 'added_by',
        as: 'AddedByRequest',
    });

    User.hasMany(RentalRequest, {
        foreignKey: 'updated_by',
        as: 'UpdatedByRequest',
    });
    RentalRequest.belongsTo(User, {
        foreignKey: 'updated_by',
        as: 'UpdatedByRequest',
    });

    User.hasMany(VerificationLog, {
        foreignKey: 'performed_by',
        as: 'PerformedVerifications',
    });
    VerificationLog.belongsTo(User, {
        foreignKey: 'performed_by',
        as: 'PerformedByVerification',
    });

    User.hasMany(LandlordSubscription, {
        foreignKey: 'landlord_user_id',
        as: 'LandlordSubscriptions',
    });
    LandlordSubscription.belongsTo(User, {
        foreignKey: 'landlord_user_id',
        as: 'SubscriptionLandlord',
    });

    SubscriptionPlan.hasMany(LandlordSubscription, {
        foreignKey: 'plan_id',
        as: 'PlanSubscriptions',
    });
    LandlordSubscription.belongsTo(SubscriptionPlan, {
        foreignKey: 'plan_id',
        as: 'SubscriptionPlan',
    });

    User.hasMany(SubscriptionBilling, {
        foreignKey: 'landlord_user_id',
        as: 'LandlordBillings',
    });
    SubscriptionBilling.belongsTo(User, {
        foreignKey: 'landlord_user_id',
        as: 'BillingLandlord',
    });

    User.hasMany(SubscriptionBilling, {
        foreignKey: 'confirmed_by',
        as: 'ConfirmedBillings',
    });
    SubscriptionBilling.belongsTo(User, {
        foreignKey: 'confirmed_by',
        as: 'BillingConfirmedBy',
    });

    LandlordSubscription.hasMany(SubscriptionBilling, {
        foreignKey: 'subscription_id',
        as: 'SubscriptionInvoices',
    });
    SubscriptionBilling.belongsTo(LandlordSubscription, {
        foreignKey: 'subscription_id',
        as: 'BillingSubscription',
    });

    SubscriptionPlan.hasMany(SubscriptionBilling, {
        foreignKey: 'plan_id',
        as: 'PlanInvoices',
    });
    SubscriptionBilling.belongsTo(SubscriptionPlan, {
        foreignKey: 'plan_id',
        as: 'BillingPlan',
    });
};

const assignRoutes = (app) => {
    app.use('/api/landlords', landlordControllers);
    app.use('/api/properties', propertyControllers);
    app.use('/api/rental-requests', rentalRequestControllers);
    app.use('/api/queue', queueControllers);
    app.use('/api/admin', adminControllers);
    app.use('/api/subscriptions', subscriptionControllers);
    app.use('/api/dashboard', dashboardControllers);
};

module.exports = {
    associate,
    assignRoutes,
};
