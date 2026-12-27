// app.json holds the settings; this adds what depends on the computer or the build.
// google-services.json is kept out of the public repository: on EAS it comes from the secret
// file variable GOOGLE_SERVICES_JSON, on this computer from mobile/google-services.json.
/* global module, __dirname, process */
const fs = require("fs");
const path = require("path");

// Plain http lets anyone on the same Wi-Fi read the sign-in tokens on their way. It stays allowed
// only while the server's address is http (the app talks to this computer over the Wi-Fi); an APK
// built while the address is https refuses plain http. The address is read as src/config.js reads
// it. An APK that allows http works with an https address too, so an update can move the address
// to https before the next APK.
const allowsPlainHttp = (config) =>
  !String(process.env.EXPO_PUBLIC_API_URL || config.extra?.apiUrl || "").startsWith("https://");

const withPlainHttp = (plugins, allowed) =>
  plugins.map((plugin) =>
    Array.isArray(plugin) && plugin[0] === "expo-build-properties"
      ? [plugin[0], { ...plugin[1], android: { ...plugin[1]?.android, usesCleartextTraffic: allowed } }]
      : plugin,
  );

module.exports = ({ config }) => {
  const local = fs.existsSync(path.join(__dirname, "google-services.json")) ? "./google-services.json" : undefined;
  const file = process.env.GOOGLE_SERVICES_JSON || local;
  return {
    ...config,
    plugins: withPlainHttp(config.plugins ?? [], allowsPlainHttp(config)),
    android: { ...config.android, ...(file ? { googleServicesFile: file } : {}) },
  };
};
