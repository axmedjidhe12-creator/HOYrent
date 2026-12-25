module.exports = {
    landlord_findAllRoles: ["View Landlords", "Edit Landlord Profile", "Verify Landlords", "Manage Verifications"],
    landlord_findOneRoles: ["View Landlords", "Edit Landlord Profile", "Verify Landlords", "Public Access"],
    landlord_createRoles: ["Edit Landlord Profile", "Add Landlords"],
    landlord_saveRoles: ["Edit Landlord Profile", "Edit Landlords"],
    landlord_verifyRoles: ["Verify Landlords", "Manage Verifications"],

    property_findAllRoles: ["View Properties", "Add Properties", "Edit Properties", "Verify Properties", "View Own Properties", "Edit Own Properties"],
    property_findOneRoles: ["View Properties", "View Verified Properties", "Add Properties", "Edit Properties", "Verify Properties", "View Own Properties", "Edit Own Properties", "Public Access"],
    property_findVerifiedRoles: ["View Verified Properties", "View Properties", "Public Access"],
    property_createRoles: ["Add Properties"],
    property_saveRoles: ["Edit Properties", "Add Properties", "Edit Own Properties"],
    property_destroyRoles: ["Delete Properties", "Edit Properties"],
    property_verifyRoles: ["Verify Properties", "Manage Verifications"],

    rental_request_findAllRoles: ["View Rental Requests", "Submit Rental Request", "Manage Rental Queue", "View Queue", "View Own Requests"],
    rental_request_findOneRoles: ["View Rental Requests", "Submit Rental Request", "Manage Rental Queue", "View Queue", "View Own Requests"],
    rental_request_createRoles: ["Submit Rental Request"],
    rental_request_saveRoles: ["Manage Rental Queue", "View Rental Requests", "Submit Rental Request"],

    queue_findRoles: ["View Queue", "Manage Rental Queue", "View Properties", "View Own Requests"],
    queue_myRoles: ["Submit Rental Request", "View Queue", "View Rental Requests"],
    queue_userRoles: ["Manage Rental Queue", "View Users"],
    queue_positionRoles: ["Submit Rental Request", "View Queue", "View Rental Requests"],
    queue_leaveRoles: ["Submit Rental Request", "View Queue"],
    queue_manageRoles: ["Manage Rental Queue"],

    admin_dashboardRoles: ["View Admin Dashboard", "Manage Verifications", "Manage Clients"],
    admin_verificationRoles: ["Manage Verifications", "Verify Landlords", "Verify Properties", "View Admin Dashboard"],

    subscription_viewRoles: ["View Subscription", "Manage Own Subscription", "Manage Subscriptions"],
    subscription_manageOwnRoles: ["Manage Own Subscription"],
    subscription_adminRoles: ["Manage Subscriptions", "Manage Clients"],
};
