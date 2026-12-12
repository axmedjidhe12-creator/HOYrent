const roles = {};

const mergeNestedObjects = (obj) => {
  const merged = {};
  Object.values(obj).forEach((subObj) => {
    Object.assign(merged, subObj);
  });
  return merged;
};

// Use eager glob to import all .js files in this directory except index.js
const modules = import.meta.glob("./*.js", { eager: true });

for (const path in modules) {
  if (path !== "./index.js") {
    // Each module exports an object (e.g. { account_and_settings: { ... } })
    // We want the inner objects
    Object.assign(roles, modules[path]);
  }
}

const mergedRoles = mergeNestedObjects(roles);
export default mergedRoles;
