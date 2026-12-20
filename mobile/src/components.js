import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import Svg, { Path } from "react-native-svg";

import { DOOR_PATH, MARK_PATH } from "../../frontend/src/lib/logoMark";
import { useLanguage } from "./i18n";
import { colors } from "./theme";

export function Logo({ size = 40, color = colors.navy }) {
  return (
    <Svg width={(size * 103) / 166} height={size} viewBox="0 0 103 166">
      <Path fill={color} d={MARK_PATH} />
      <Path fill={colors.orange} d={DOOR_PATH} />
    </Svg>
  );
}

/** Orange buttons carry navy text: white on orange is hard to read. */
export function Button({ title, onPress, variant = "primary", busy = false }) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={busy}
      onPress={onPress}
      style={({ pressed }) => [styles.button, styles[variant], (pressed || busy) && styles.dimmed]}
    >
      {busy ? (
        <ActivityIndicator color={variant === "danger" ? "#FFFFFF" : colors.navy} />
      ) : (
        <Text style={[styles.buttonText, variant === "danger" && styles.onDanger]}>{title}</Text>
      )}
    </Pressable>
  );
}

export function Field({ label, ...props }) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={colors.muted}
        style={styles.input}
        {...props}
      />
    </View>
  );
}

export function Card({ children, onPress, style }) {
  if (!onPress) return <View style={[styles.card, style]}>{children}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.card, style, pressed && styles.dimmed]}
    >
      {children}
    </Pressable>
  );
}

const TONES = {
  accepted: colors.success,
  active: colors.success,
  pending: colors.warning,
  under_review: colors.info,
  rejected: colors.danger,
  cancelled: colors.danger,
  expired: colors.muted,
};

export function Status({ value }) {
  const { t } = useLanguage();
  const words = String(value ?? "").replace(/_/g, " ");
  const tone = TONES[value] ?? colors.muted;
  return (
    <Text style={[styles.status, { color: tone, borderColor: tone }]}>
      {t(words.charAt(0).toUpperCase() + words.slice(1))}
    </Text>
  );
}

export function Loading() {
  return (
    <View style={styles.message}>
      <ActivityIndicator size="large" color={colors.orange} />
    </View>
  );
}

/** An error or an empty list, with an optional button. */
export function Message({ text, action, onPress }) {
  return (
    <View style={styles.message}>
      <Text style={styles.messageText}>{text}</Text>
      {action ? <Button title={action} onPress={onPress} /> : null}
    </View>
  );
}

export const money = (price, currency) =>
  `${Number(price ?? 0).toLocaleString("en-US")} ${currency ?? ""}`.trim();

export const day = (value) => (value ? String(value).slice(0, 10) : "—");

const styles = StyleSheet.create({
  button: {
    minHeight: 48,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  primary: { backgroundColor: colors.orange, borderColor: colors.orange },
  outline: { backgroundColor: colors.card, borderColor: colors.navy },
  danger: { backgroundColor: colors.danger, borderColor: colors.danger },
  dimmed: { opacity: 0.7 },
  buttonText: { color: colors.navy, fontSize: 16, fontWeight: "600" },
  onDanger: { color: "#FFFFFF" },
  field: { gap: 6 },
  label: { color: colors.text, fontWeight: "600" },
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    backgroundColor: colors.card,
    color: colors.text,
    fontSize: 16,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    gap: 8,
  },
  status: {
    alignSelf: "flex-start",
    borderWidth: 1,
    borderRadius: 99,
    paddingHorizontal: 10,
    paddingVertical: 2,
    fontSize: 12,
    fontWeight: "600",
  },
  message: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24, gap: 16 },
  messageText: { color: colors.muted, fontSize: 16, textAlign: "center" },
});
