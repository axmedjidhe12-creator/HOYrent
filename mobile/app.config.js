// app.json holds the settings; this adds the Firebase file that push notifications need.
// google-services.json is kept out of the public repository: on EAS it comes from the secret
// file variable GOOGLE_SERVICES_JSON, on this computer from mobile/google-services.json.
/* global module, __dirname */
const fs = require("fs");
const path = require("path");

module.exports = ({ config }) => {
  const local = fs.existsSync(path.join(__dirname, "google-services.json")) ? "./google-services.json" : undefined;
  const file = process.env.GOOGLE_SERVICES_JSON || local;
  return file ? { ...config, android: { ...config.android, googleServicesFile: file } } : config;
};
