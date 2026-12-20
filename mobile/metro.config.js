// The app shares the Somali dictionary and the logo with the website.
const path = require("path");
const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);
config.watchFolders = [
  ...(config.watchFolders ?? []),
  path.resolve(__dirname, "../frontend/src/i18n"),
  path.resolve(__dirname, "../frontend/src/lib"),
];

module.exports = config;
