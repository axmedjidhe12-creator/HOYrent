// modules/index.js
const fs = require('fs');
const path = require('path');

const loadModules = () => {
  const modulesDir = __dirname;

  return fs
    .readdirSync(modulesDir)
    .filter((file) => file !== 'index.js' && path.extname(file) === '.js')
    .map((file) => require(path.join(modulesDir, file)));
};

const initializeAssociations = () => {
  loadModules().forEach((module) => {
    if (typeof module.associate === 'function') {
      module.associate();
    }
  });
};

const initializeModules = (app) => {
  loadModules().forEach((module) => {
    if (typeof module.assignRoutes === 'function') {
      module.assignRoutes(app);
    }
  });
};

module.exports = initializeModules;
module.exports.initializeAssociations = initializeAssociations;
