export const human_resourses = {
  //#region Start of Employee Permissions
  employee: {
    view: ["View Employees", "HR Manager"],
    detail: ["View Employees", "HR Manager"],
    add: ["Add Employees", "HR Manager"],
    edit: ["Edit Employees", "HR Manager"],
    delete: ["Delete Employees", "HR Manager"],
  },
  //#endregion End of Employee Permissions

  //#region Start of User Permissions
  user: {
    view: ["View Users"],
    detail: ["View Users", "View Detail"],
    add: ["Add Users"],
    edit: ["Edit Users"],
    delete: ["Delete Users"],
  },
  //#endregion End of User Permissions

  //#region Start of Role Permissions
  role: {
    view: ["View Role"],
    add: ["Add Role"],
    edit: ["Edit Role"],
    delete: ["Delete Role"],
  },
  //#endregion End of Role Permissions
};
