// The app shares the website's dictionary, logo, search choices, countries and menu pictures.
const path = require("path");
const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);
config.watchFolders = [
  ...(config.watchFolders ?? []),
  path.resolve(__dirname, "../frontend/src/i18n"),
  path.resolve(__dirname, "../frontend/src/lib"),
  path.resolve(__dirname, "../frontend/src/features/landing/utils"),
  path.resolve(__dirname, "../frontend/src/data"),
  // The permission names of each page.
  path.resolve(__dirname, "../frontend/src/app/slices/role"),
  path.resolve(__dirname, "../frontend/src/assets/nav"),
];
// Files taken from the website (the menu pictures) need this app's packages, not the website's.
config.resolver.nodeModulesPaths = [path.resolve(__dirname, "node_modules")];

module.exports = config;
