export const account_and_settings = {
  //#region Start of Company Permissions
  company: {
    view: ["Manage Companies", "Preferences"],
    detail: ["Manage Companies", "Preferences"],
    add: ["Manage Companies", "Preferences"],
    edit: ["Manage Companies", "Preferences"],
    delete: ["Manage Companies", "Preferences"],
  },
  //#endregion End of Company Permissions

  //#region Start of Client Permissions
  client: {
    view: ["Manage Clients"],
    detail: ["Manage Clients"],
    add: ["Manage Clients"],
    edit: ["Manage Clients"],
    delete: ["Manage Clients"],
  },
  //#endregion End of Client Permissions

  //#region Start of Account / Profile Permissions
  // Independent from Preferences so Profile can be granted without Settings.
  account: {
    view: ["View Profile"],
    detail: ["View Profile"],
    edit: ["View Profile"],
  },
  //#endregion End of Account / Profile Permissions

  //#region Start of Settings Permissions
  settings: {
    view: ["Preferences"],
    edit: ["Preferences"],
  },
  //#endregion End of Settings Permissions
};
