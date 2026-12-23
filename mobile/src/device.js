// What the app asks the phone for: the camera and photographs for a profile picture,
// and permission to show notifications (asked once a person is signed in).
import { useEffect } from "react";
import { requireOptionalNativeModule } from "expo";
import { AppState, Platform } from "react-native";
import * as ImagePicker from "expo-image-picker";
import * as Notifications from "expo-notifications";

import { request } from "./api";
import { useAuth } from "./auth";
import { useLanguage } from "./i18n";

// The browser preview has no notifications.
const phone = Platform.OS !== "web";
const CHANNEL = "default";
const EVERY_MS = 30000;

if (phone) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldPlaySound: true,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
}

/**
 * The person takes a picture, or chooses one (the phone's own picker needs no permission).
 * Gives `{ asset }`, `{ denied: true }`, or null when they change their mind.
 * A paper (an ID, a deed) is taken whole; a profile picture is cropped square.
 */
export async function pickPicture(from, paper = false) {
  const camera = from === "camera";
  if (camera && !(await ImagePicker.requestCameraPermissionsAsync()).granted) return { denied: true };
  const open = camera ? ImagePicker.launchCameraAsync : ImagePicker.launchImageLibraryAsync;
  const result = await open(
    paper
      ? { mediaTypes: ["images"], quality: 0.7 }
      : { mediaTypes: ["images"], allowsEditing: true, aspect: [1, 1], quality: 0.6 },
  );
  return result.canceled ? null : { asset: result.assets[0] };
}

// What the website takes for a landlord's papers: a PDF, a picture or a Word file, up to 10 MB.
const PAPER_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];
export const MAX_PAPER_BYTES = 10 * 1024 * 1024;

/**
 * Whether the phone's files can be opened. The file picker is native code: an app installed
 * before it was added can only offer pictures, and a browser has its own.
 */
export const canPickFiles = !phone || Boolean(requireOptionalNativeModule("ExpoDocumentPicker"));

/** The person chooses a file from the phone: gives the asset, or null when they change their mind. */
export async function pickFile() {
  const { getDocumentAsync } = await import("expo-document-picker");
  const result = await getDocumentAsync({ type: PAPER_TYPES, copyToCacheDirectory: true, base64: false });
  return result.canceled ? null : result.assets[0];
}

/** The person chooses up to `limit` photographs from the phone (its own picker needs no permission). */
export async function pickPictures(limit) {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["images"],
    allowsMultipleSelection: true,
    selectionLimit: limit,
    quality: 0.7,
  });
  return result.canceled ? [] : result.assets;
}

// Android shows notifications, and asks about them, only once a channel exists.
const makeChannel = () =>
  Platform.OS === "android"
    ? Notifications.setNotificationChannelAsync(CHANNEL, {
        name: "HooyRent",
        importance: Notifications.AndroidImportance.HIGH,
      })
    : Promise.resolve();

async function askToNotify() {
  await makeChannel();
  const current = await Notifications.getPermissionsAsync();
  if (current.granted || !current.canAskAgain) return current;
  return Notifications.requestPermissionsAsync();
}

/** Asks only a person who has never been asked; after that the phone's settings decide. */
export async function askToNotifyOnce() {
  if (!phone) return;
  const { status } = await Notifications.getPermissionsAsync();
  if (status === Notifications.PermissionStatus.UNDETERMINED) await askToNotify();
}

/**
 * A notification of the phone's own for something the app itself has to say.
 * Nothing shows in a browser, or when the person has not allowed notifications.
 */
export async function announce(title, body) {
  if (!phone) return;
  try {
    if (!(await Notifications.getPermissionsAsync()).granted) return;
    await makeChannel();
    await Notifications.scheduleNotificationAsync({ content: { title, body }, trigger: { channelId: CHANNEL } });
  } catch {
    // The notice inside the app still shows.
  }
}

/**
 * Shows the server's new notifications as the phone's own, while the app is running.
 * Reaching a closed app would need a push service (Firebase), which is not set up.
 */
export function useNotificationAlerts() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const userId = user?.id;

  useEffect(() => {
    if (!phone || !userId) return undefined;
    // The newest one already seen: what was there before is not announced.
    let newest = null;
    let stopped = false;
    const look = async () => {
      try {
        const list = await request("/api/notifications");
        if (stopped || !Array.isArray(list)) return;
        const fresh = newest === null ? [] : list.filter((item) => item.id > newest && !item.seen);
        newest = list.reduce((top, item) => Math.max(top, item.id), newest ?? 0);
        for (const item of fresh.slice(0, 3)) {
          await Notifications.scheduleNotificationAsync({
            content: { title: "HooyRent", body: t(item.message) },
            trigger: { channelId: CHANNEL },
          });
        }
      } catch {
        // No connection: the next look tries again.
      }
    };
    askToNotify().catch(() => {});
    look();
    const timer = setInterval(() => AppState.currentState === "active" && look(), EVERY_MS);
    const watch = AppState.addEventListener("change", (state) => state === "active" && look());
    return () => {
      stopped = true;
      clearInterval(timer);
      watch.remove();
    };
  }, [userId, t]);
}
