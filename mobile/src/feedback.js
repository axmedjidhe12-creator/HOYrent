// Short notices and "are you sure?" questions. Alert.alert does nothing in a browser,
// so the app draws its own, in the website's style.
import { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";
import { Modal, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { CircleAlert, CircleCheck, Info } from "lucide-react-native";

import { useLanguage } from "./i18n";
import { useTheme } from "./theme";
import { Button, Txt } from "./ui";

const FeedbackContext = createContext(null);
const ICONS = { success: [CircleCheck, "success"], error: [CircleAlert, "danger"], info: [Info, "info"] };

export function FeedbackProvider({ children }) {
  const { c } = useTheme();
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();
  const [notice, setNotice] = useState(null);
  const [question, setQuestion] = useState(null);
  const timer = useRef(null);

  const toast = useCallback((title, { description, type = "info" } = {}) => {
    clearTimeout(timer.current);
    setNotice({ title, description, type });
    timer.current = setTimeout(() => setNotice(null), 4500);
  }, []);

  /** Resolves to true when the person agrees. */
  const confirm = useCallback((options) => new Promise((resolve) => setQuestion({ ...options, resolve })), []);

  const answer = (agreed) => {
    question.resolve(agreed);
    setQuestion(null);
  };

  const value = useMemo(() => ({ toast, confirm }), [toast, confirm]);
  const [Icon, tone] = ICONS[notice?.type ?? "info"];

  return (
    <FeedbackContext.Provider value={value}>
      {children}
      {notice ? (
        <View pointerEvents="none" style={[styles.toastArea, { top: insets.top + 12 }]}>
          <View
            accessibilityRole="alert"
            style={[styles.toast, { backgroundColor: c.popover, borderColor: c.border }]}
          >
            <Icon size={18} color={c[tone]} />
            <View style={styles.grow}>
              <Txt variant="sm" weight={600}>
                {notice.title}
              </Txt>
              {notice.description ? (
                <Txt variant="sm" color={c.muted}>
                  {notice.description}
                </Txt>
              ) : null}
            </View>
          </View>
        </View>
      ) : null}
      <Modal visible={Boolean(question)} transparent animationType="fade" onRequestClose={() => answer(false)}>
        {question ? (
          <View style={[styles.overlay, { backgroundColor: c.overlay }]}>
            <View style={[styles.dialog, { backgroundColor: c.popover, borderColor: c.border }]}>
              <Txt variant="h3">{question.title}</Txt>
              <Txt variant="sm" color={c.muted}>
                {question.message}
              </Txt>
              <View style={styles.actions}>
                <Button title={t("Cancel")} variant="outline" onPress={() => answer(false)} />
                <Button title={question.confirmText} variant="destructive" onPress={() => answer(true)} />
              </View>
            </View>
          </View>
        ) : null}
      </Modal>
    </FeedbackContext.Provider>
  );
}

export const useFeedback = () => useContext(FeedbackContext);

const styles = StyleSheet.create({
  toastArea: { position: "absolute", left: 16, right: 16, zIndex: 100, alignItems: "center" },
  toast: { flexDirection: "row", gap: 10, width: "100%", maxWidth: 420, borderWidth: 1, borderRadius: 12, padding: 14 },
  grow: { flex: 1 },
  overlay: { flex: 1, justifyContent: "center", alignItems: "center", padding: 24 },
  dialog: { width: "100%", maxWidth: 380, borderWidth: 1, borderRadius: 14, padding: 18, gap: 10 },
  actions: { flexDirection: "row", justifyContent: "flex-end", gap: 8, marginTop: 8 },
});
