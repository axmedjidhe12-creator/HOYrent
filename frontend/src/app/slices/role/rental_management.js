export const rental_management = {
  //#region Start of Landlord Permissions
  landlord: {
    view: ["View Landlords", "Verify Landlords", "Manage Verifications", "Edit Landlord Profile"],
    detail: ["View Landlords", "Verify Landlords", "Edit Landlord Profile"],
    add: ["Edit Landlord Profile", "Add Landlords"],
    edit: ["Edit Landlord Profile", "Edit Landlords"],
    verify: ["Verify Landlords", "Manage Verifications"],
  },
  //#endregion End of Landlord Permissions

  //#region Start of Property Permissions
  property: {
    // Management list (/properties) — not for tenant "View Verified Properties"
    view: ["View Properties", "Add Properties", "Edit Properties", "Verify Properties", "View Own Properties", "Edit Own Properties"],
    // Detail can be opened from Browse (verified) or management
    detail: ["View Properties", "View Verified Properties", "Add Properties", "Edit Properties", "Verify Properties", "View Own Properties", "Edit Own Properties"],
    add: ["Add Properties"],
    edit: ["Edit Properties", "Add Properties", "Edit Own Properties"],
    delete: ["Delete Properties", "Edit Properties"],
    verify: ["Verify Properties", "Manage Verifications"],
    // Tenant browse catalog
    browse: ["View Verified Properties"],
  },
  //#endregion End of Property Permissions

  //#region Start of Rental Request Permissions
  rentalRequest: {
    view: ["View Rental Requests", "Submit Rental Request", "Manage Rental Queue", "View Queue", "View Own Requests"],
    detail: ["View Rental Requests", "Submit Rental Request", "Manage Rental Queue", "View Queue", "View Own Requests"],
    add: ["Submit Rental Request"],
    edit: ["Manage Rental Queue", "View Rental Requests", "Submit Rental Request"],
  },
  //#endregion End of Rental Request Permissions

  //#region Start of Queue Permissions
  queue: {
    view: ["View Queue", "Manage Rental Queue", "View Properties", "Submit Rental Request"],
    my: ["Submit Rental Request", "View Queue", "View Rental Requests"],
    position: ["Submit Rental Request", "View Queue", "View Rental Requests"],
    leave: ["Submit Rental Request", "View Queue"],
    manage: ["Manage Rental Queue"],
  },
  //#endregion End of Queue Permissions

  //#region Start of Admin / Verification Permissions
  rentalAdmin: {
    view: ["View Admin Dashboard", "Manage Verifications", "Manage Clients"],
    verify: ["Manage Verifications", "Verify Landlords", "Verify Properties", "View Admin Dashboard"],
  },
  //#endregion End of Admin / Verification Permissions

  //#region Start of Subscription Permissions
  subscription: {
    view: ["View Subscription", "Manage Own Subscription", "Manage Subscriptions"],
    manage: ["Manage Own Subscription"],
    admin: ["Manage Subscriptions", "Manage Clients"],
  },
  //#endregion End of Subscription Permissions
};
