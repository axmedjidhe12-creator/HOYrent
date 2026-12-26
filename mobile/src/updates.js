// Brings a published change to the phone without reinstalling, and says when it has arrived.
// The app looks when it opens and when it comes back. A change that arrives soon after opening is
// applied at once; one that arrives while the app is in use waits, with a notice to restart.
// The news that a change is ready reaches the closed app as a push (backend/scripts/announce-update.js).
import { useEffect, useRef, useState } from "react";
import { AppState, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Download, RefreshCw } from "lucide-react-native";
import * as SecureStore from "expo-secure-store";
import * as Updates from "expo-updates";

import { announce, askToNotifyOnce } from "./device";
import { useFeedback } from "./feedback";
import { useLanguage } from "./i18n";
import { useTheme } from "./theme";
import { Button, Txt } from "./ui";

const STARTED = Date.now();
// A change that arrives this soon after opening is applied at once: nothing has been typed yet.
const JUST_OPENED = 15000;
// Later on a restart would lose what is being typed, so it waits until the app has been left this long.
const AWAY_MS = 5 * 60000;
// The last version this phone told its person about.
const ANNOUNCED = "announcedUpdate";

const restart = () => Updates.reloadAsync().catch(() => {});

async function fetchLatest() {
  try {
    const { isAvailable } = await Updates.checkForUpdateAsync();
    if (isAvailable) await Updates.fetchUpdateAsync();
  } catch {
    // No internet, or a development run: the next time the app comes forward tries again.
  }
}

/**
 * The person brings the newest version in themselves: it looks, downloads and restarts the app.
 * A version that has already arrived is put in at once.
 */
export function UpdateButton() {
  const { c } = useTheme();
  const { t } = useLanguage();
  const { isUpdatePending, isChecking, isDownloading } = Updates.useUpdates();
  // "latest" once it found nothing newer, "failed" when it could not look.
  const [found, setFound] = useState("");
  const [busy, setBusy] = useState(false);
  if (!Updates.isEnabled) return null;

  const press = async () => {
    if (isUpdatePending) return restart();
    setBusy(true);
    setFound("");
    try {
      const { isAvailable } = await Updates.checkForUpdateAsync();
      if (!isAvailable) return setFound("latest");
      const { isNew } = await Updates.fetchUpdateAsync();
      if (isNew) return restart();
      setFound("latest");
    } catch {
      setFound("failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.update}>
      <Button
        title={t(isUpdatePending ? "Update now" : "Check for updates")}
        icon={isUpdatePending ? Download : RefreshCw}
        variant={isUpdatePending ? "primary" : "outline"}
        busy={busy || isChecking || isDownloading}
        onPress={press}
      />
      {found ? (
        <Txt variant="xs" color={found === "failed" ? c.danger : c.muted} center>
          {t(found === "failed" ? "Could not look for updates. Check the internet and try again." : "You have the latest version.")}
        </Txt>
      ) : null}
    </View>
  );
}

/** Looks for changes, applies them, and tells the person: a notification, a notice and a line after the restart. */
export function UpdateWatcher() {
  const { c } = useTheme();
  const { t } = useLanguage();
  const { toast } = useFeedback();
  const insets = useSafeAreaInsets();
  const { isUpdatePending, downloadedUpdate } = Updates.useUpdates();
  // The effects below say things, but must not run again just because the language changed.
  const words = useRef({ t, toast });
  words.current = { t, toast };
  // The change that arrived while the app is in use, and the one the person said "later" to.
  const [waiting, setWaiting] = useState(null);
  const [later, setLater] = useState(null);
  const arrived = isUpdatePending ? (downloadedUpdate?.updateId ?? "rollback") : null;

  // Look for a change now, and every time the app comes forward.
  useEffect(() => {
    if (!Updates.isEnabled) return undefined;
    askToNotifyOnce().catch(() => {});
    fetchLatest();
    const watch = AppState.addEventListener("change", (state) => state === "active" && fetchLatest());
    return () => watch.remove();
  }, []);

  // A change has been downloaded. Just after opening it goes in at once, and after the restart a
  // line says so; the news that it was ready came earlier, as a push to the closed app.
  useEffect(() => {
    if (!arrived) return undefined;
    if (Date.now() - STARTED < JUST_OPENED) {
      restart();
      return undefined;
    }
    announce(words.current.t("HooyRent update"), words.current.t("A new version of the app has arrived."));
    setWaiting(arrived);
    let leftAt = null;
    const watch = AppState.addEventListener("change", (state) => {
      if (state === "background") leftAt = Date.now();
      else if (state === "active" && leftAt && Date.now() - leftAt > AWAY_MS) restart();
    });
    return () => watch.remove();
  }, [arrived]);

  // After the restart: a version this phone has not yet told its person about is news.
  useEffect(() => {
    const id = Updates.updateId;
    if (!Updates.isEnabled || !id) return;
    SecureStore.getItemAsync(ANNOUNCED)
      .then(async (before) => {
        if (before === id) return;
        await SecureStore.setItemAsync(ANNOUNCED, id);
        // The version inside a fresh install is not news; one that arrived by itself is.
        if (!Updates.isEmbeddedLaunch) {
          const { t: say, toast: show } = words.current;
          show(say("HooyRent is updated"), { description: say("You now have the latest version."), type: "success" });
        }
      })
      .catch(() => {});
  }, []);

  if (!waiting || later === waiting) return null;
  return (
    <View pointerEvents="box-none" style={[styles.area, { top: insets.top + 12 }]}>
      <View accessibilityRole="alert" style={[styles.card, { backgroundColor: c.popover, borderColor: c.border }]}>
        <View style={styles.head}>
          <RefreshCw size={18} color={c.info} />
          <View style={styles.grow}>
            <Txt variant="sm" weight={600}>
              {t("A new version is ready")}
            </Txt>
            <Txt variant="sm" color={c.muted}>
              {t("Restart to start using it.")}
            </Txt>
          </View>
        </View>
        <View style={styles.actions}>
          <Button title={t("Later")} variant="outline" size="sm" onPress={() => setLater(waiting)} />
          <Button title={t("Restart now")} size="sm" onPress={restart} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  area: { position: "absolute", left: 16, right: 16, zIndex: 100, alignItems: "center" },
  card: { width: "100%", maxWidth: 420, borderWidth: 1, borderRadius: 12, padding: 14, gap: 12 },
  head: { flexDirection: "row", gap: 10 },
  grow: { flex: 1 },
  actions: { flexDirection: "row", justifyContent: "flex-end", gap: 8 },
  update: { gap: 6 },
});
