// What the app asks the phone for: the camera and photographs for a profile picture,
// and permission to show notifications (asked once a person is signed in).
import { useEffect } from "react";
import { requireOptionalNativeModule } from "expo";
import { AppState, Platform } from "react-native";
import * as ImagePicker from "expo-image-picker";
import * as Notifications from "expo-notifications";
import * as SecureStore from "expo-secure-store";

import { request } from "./api";
import { useAuth } from "./auth";
import { useLanguage } from "./i18n";
import { registerPushToken } from "./push";

// The browser preview has no notifications.
const phone = Platform.OS !== "web";
const CHANNEL = "default";
const EVERY_MS = 30000;
// Shown one by one up to this many; more than that becomes one notification that counts them.
const MAX_SHOWN = 3;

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

// The newest notification already shown on this phone, kept for each person.
const shownKey = (userId) => `hooyrent.notified.${userId}`;
const readShown = async (userId) => {
  const value = Number(await SecureStore.getItemAsync(shownKey(userId)).catch(() => null));
  return Number.isFinite(value) && value > 0 ? value : null;
};
const saveShown = (userId, id) => SecureStore.setItemAsync(shownKey(userId), String(id)).catch(() => {});

/**
 * The server's notifications on the phone. With push (the app from 1.1.3, built with Firebase)
 * the server sends each one, open app or closed, and the phone shows it.
 * Without push the app shows them itself: those that came while it was closed as soon as it
 * opens, and new ones every 30 seconds while it is open.
 */
export function useNotificationAlerts() {
  const { user } = useAuth();
  const { t, language } = useLanguage();
  const userId = user?.id;

  useEffect(() => {
    if (!phone || !userId) return undefined;
    // The newest one already shown. On a phone that has shown nothing yet, every unread one is new.
    let newest;
    let stopped = false;
    let looking = false;
    // With push on, the phone has shown them already: the app only keeps count, never shows twice.
    let pushing = false;
    const look = async () => {
      if (looking) return;
      looking = true;
      try {
        if (newest === undefined) newest = await readShown(userId);
        const list = await request("/api/notifications");
        if (stopped || !Array.isArray(list)) return;
        const fresh = list
          .filter((item) => item.id > (newest ?? 0) && !item.seen)
          .sort((a, b) => a.id - b.id);
        newest = list.reduce((top, item) => Math.max(top, item.id), newest ?? 0);
        await saveShown(userId, newest);
        if (pushing || !fresh.length || !(await Notifications.getPermissionsAsync()).granted) return;
        const shown = fresh.length > MAX_SHOWN ? fresh.slice(-(MAX_SHOWN - 1)) : fresh;
        for (const item of shown) {
          await Notifications.scheduleNotificationAsync({
            content: { title: "HooyRent", body: t(item.message) },
            trigger: { channelId: CHANNEL },
          });
        }
        if (fresh.length > shown.length) {
          await Notifications.scheduleNotificationAsync({
            content: {
              title: "HooyRent",
              body: t("You have {count} new notifications.").replace("{count}", String(fresh.length)),
            },
            trigger: { channelId: CHANNEL },
          });
        }
      } catch {
        // No connection: the next look tries again.
      } finally {
        looking = false;
      }
    };
    const start = async () => {
      await askToNotify().catch(() => {});
      pushing = await registerPushToken(language);
      if (!stopped) look();
    };
    start();
    const timer = setInterval(() => AppState.currentState === "active" && look(), EVERY_MS);
    const watch = AppState.addEventListener("change", (state) => state === "active" && look());
    // Firebase sometimes gives the phone a new token: the server is given it too.
    const renewed = Notifications.addPushTokenListener(() => {
      registerPushToken(language).then((on) => {
        if (!stopped) pushing = on;
      });
    });
    return () => {
      stopped = true;
      clearInterval(timer);
      watch.remove();
      renewed.remove();
    };
  }, [userId, t, language]);
}
