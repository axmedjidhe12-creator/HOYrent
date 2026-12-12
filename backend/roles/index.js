const fs = require('fs');
const path = require('path');

const allRoles = {};

const files = fs.readdirSync(__dirname);
files.forEach((file) => {
  if (file !== 'index.js' && file.endsWith('.js')) {
    const roleGroup = require(path.join(__dirname, file));
    Object.assign(allRoles, roleGroup);
  }
});

module.exports = allRoles;
