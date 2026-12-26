// Push notifications: the server is given this phone's Expo push token and sends each new
// notification through Expo and Firebase, so it arrives even when the app is closed.
// An app built without Firebase (before 1.1.3) has no token; it shows notifications itself
// while it is open (useNotificationAlerts in device.js).
import Constants from "expo-constants";
import * as Notifications from "expo-notifications";
import * as Updates from "expo-updates";
import { Platform } from "react-native";

import { request } from "./api";

const phone = Platform.OS === "android" || Platform.OS === "ios";
const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
const PATH = "/api/notifications/push-token";

// The token the server was last given, so logging out can take it back.
let given = null;

const pushToken = async () => (await Notifications.getExpoPushTokenAsync({ projectId })).data;

/**
 * Gives the server this phone's token, with the language its notifications are to be in and the
 * app's runtime, so news of a published app update reaches only the phones it is for.
 * True when the server took it; false when this phone has none (no Firebase, no permission).
 */
export async function registerPushToken(language) {
  if (!phone) return false;
  try {
    if (!(await Notifications.getPermissionsAsync()).granted) return false;
    const token = await pushToken();
    const runtime = Updates.runtimeVersion ?? null;
    await request(PATH, { method: "POST", body: { token, language, runtime } });
    given = token;
    return true;
  } catch {
    return false;
  }
}

/** On logout: the server stops sending this person's notifications to this phone. */
export async function forgetPushToken() {
  if (!phone) return;
  try {
    const token = given ?? (await pushToken());
    given = null;
    await request(PATH, { method: "DELETE", body: { token } });
  } catch {
    // No token or no connection: signing in as someone else moves the phone to them.
  }
}
