const roles = require("./roles/index.js");

module.exports = Object.freeze({
    role_findAllRoles: ["View Role", "View Users"],
    role_createRoles: ["Add Role"],
    role_saveRoles: ["Edit Role"],
    role_destroyRoles: ["Delete Role"],

    user_findAllRoles: ["View Users"],
    user_findOneRoles: ["View Users"],
    user_createRoles: ["Add Users"],
    user_saveRoles: ["Edit Users"],
    user_destroyRoles: ["Delete Users"],

    ...roles,
});
