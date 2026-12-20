import Constants from "expo-constants";

// While developing, the server runs on the same computer that serves the app to the phone.
const host = Constants.expoConfig?.hostUri?.split(":")[0];

export const API_URL = process.env.EXPO_PUBLIC_API_URL || `http://${host || "localhost"}:4000`;

// The server only answers clients without a web address when they identify as the app
// (backend/middlewares/mobileCredentials.js). This is a label, not a secret.
export const APP_HEADERS = {
  "x-react-native-app": "8f30cc7e-4b7b-4f57-8c14-9c6a6f6a4f5c",
  "User-Agent": "rnafm",
};

// The server sends uploaded photos only to known referrers; this one stands for the app.
export const photo = (uri) =>
  uri.startsWith(API_URL) ? { uri, headers: { Referer: "5e0b9aa35526d0" } } : { uri };
