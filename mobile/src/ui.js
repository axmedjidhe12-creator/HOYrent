// The building blocks of the app's design: text, buttons, fields, chips and badges.
import { useState } from "react";
import { ActivityIndicator, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { ArrowRight, Check, ChevronDown, CircleAlert, Eye, EyeOff, ShieldCheck } from "lucide-react-native";

import { useLanguage } from "./i18n";
import { useTheme } from "./theme";

export const FONTS = {
  400: "Inter_400Regular",
  500: "Inter_500Medium",
  600: "Inter_600SemiBold",
  700: "Inter_700Bold",
  800: "Inter_800ExtraBold",
};

// Size, line height, weight, letter spacing.
const TYPE = {
  hero: [30, 36, 800, -0.8],
  h1: [26, 32, 700, -0.4],
  h2: [20, 27, 700, -0.2],
  h3: [16, 22, 700, 0],
  price: [18, 24, 700, 0],
  stat: [26, 32, 700, 0],
  base: [15, 22, 400, 0],
  sm: [14, 20, 400, 0],
  xs: [12, 16, 400, 0],
  tiny: [11, 14, 500, 0],
};

export function Txt({ variant = "base", weight, color, center, style, ...props }) {
  const { c } = useTheme();
  const [fontSize, lineHeight, normal, letterSpacing] = TYPE[variant];
  return (
    <Text
      {...props}
      style={[
        { fontFamily: FONTS[weight ?? normal], fontSize, lineHeight, letterSpacing, color: color ?? c.text },
        center && { textAlign: "center" },
        style,
      ]}
    />
  );
}

const variants = (c) => ({
  primary: { fill: c.primary, line: c.primary, text: c.onPrimary },
  outline: { fill: "transparent", line: c.border, text: c.text },
  soft: { fill: c.subtle, line: c.border, text: c.text },
  softDanger: { fill: c.subtle, line: c.border, text: c.danger },
  outlineDanger: { fill: "transparent", line: c.danger, text: c.danger },
  destructive: { fill: c.dangerSolid, line: c.dangerSolid, text: c.white },
});

const HEIGHTS = { sm: 36, default: 40, lg: 48 };

export function Button({ title, onPress, variant = "primary", size = "lg", icon: Icon, busy = false, disabled = false, style }) {
  const { c } = useTheme();
  const look = variants(c)[variant];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: disabled || busy }}
      disabled={disabled || busy}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { minHeight: HEIGHTS[size], backgroundColor: look.fill, borderColor: look.line },
        (pressed || disabled || busy) && styles.dimmed,
        style,
      ]}
    >
      {busy ? <ActivityIndicator size="small" color={look.text} /> : null}
      {!busy && Icon ? <Icon size={16} color={look.text} /> : null}
      <Txt variant={size === "sm" ? "xs" : "sm"} weight={600} color={look.text} center style={styles.shrink}>
        {title}
      </Txt>
    </Pressable>
  );
}

/** The pill with its arrow in a dark circle, used to log in and sign up. */
export function ArrowButton({ title, onPress, busy = false, icon: Icon = ArrowRight }) {
  const { c } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: busy }}
      disabled={busy}
      onPress={onPress}
      style={({ pressed }) => [styles.arrowButton, { backgroundColor: c.primary }, (pressed || busy) && styles.dimmed]}
    >
      <Txt weight={700} color={c.onPrimary} style={styles.shrink}>
        {title}
      </Txt>
      <View style={[styles.arrowCircle, { backgroundColor: c.onPrimary }]}>
        {busy ? <ActivityIndicator size="small" color={c.white} /> : <Icon size={16} color={c.white} />}
      </View>
    </Pressable>
  );
}

export function Card({ children, style, onPress, label }) {
  const { c } = useTheme();
  const look = [styles.card, { backgroundColor: c.card, borderColor: c.border }, style];
  if (!onPress) return <View style={look}>{children}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [look, pressed && styles.dimmed]}
    >
      {children}
    </Pressable>
  );
}

/** A small pill. `tone` names a theme colour; `solid` fills it with that colour. */
export function Badge({ label, icon: Icon, tone, solid = false, style }) {
  const { c } = useTheme();
  const fill = solid ? c[tone] : tone === "accent" ? c.accentSubtle : c.subtle;
  const color = solid ? c.onTone : tone === "accent" ? c.accentText : c.text;
  return (
    <View style={[styles.badge, { backgroundColor: fill, borderColor: solid || tone ? "transparent" : c.border }, style]}>
      {Icon ? <Icon size={12} color={color} /> : null}
      <Txt variant="tiny" weight={600} color={color}>
        {label}
      </Txt>
    </View>
  );
}

export function VerifiedBadge({ style }) {
  const { t } = useLanguage();
  return <Badge tone="success" solid icon={ShieldCheck} label={t("Verified")} style={style} />;
}

const TONES = {
  active: "success",
  accepted: "success",
  verified: "success",
  rented: "info",
  under_review: "info",
  pending: "warning",
  rejected: "danger",
  inactive: "muted",
  cancelled: "muted",
  expired: "muted",
  approved: "success",
  paid: "success",
  present: "success",
  completed: "success",
  finalized: "success",
  open: "success",
  calculated: "info",
  disbursed: "info",
  on_leave: "info",
  holiday: "info",
  late: "warning",
  half_day: "warning",
  probation: "warning",
  returned: "warning",
  info_requested: "warning",
  partially_paid: "warning",
  awaiting_payment: "warning",
  awaiting_confirmation: "warning",
  pending_payment: "warning",
  pending_verification: "warning",
  trialing: "info",
  refunded: "muted",
  failed: "danger",
  absent: "danger",
  suspended: "danger",
  terminated: "danger",
};

export function StatusBadge({ value, label, style }) {
  const { t } = useLanguage();
  const words = String(value ?? "").replace(/_/g, " ");
  return (
    <Badge
      solid
      tone={TONES[value] ?? "muted"}
      label={t(label ?? words.charAt(0).toUpperCase() + words.slice(1))}
      style={style}
    />
  );
}

/** A rounded field with its label inside, above what is typed. */
export function Field({ label, icon: Icon, secure = false, error, fill, style, onFocus, onBlur, ...props }) {
  const { c } = useTheme();
  const { t } = useLanguage();
  const [shown, setShown] = useState(false);
  const [focused, setFocused] = useState(false);
  const Toggle = shown ? EyeOff : Eye;
  const line = error ? c.danger : focused ? c.primary : c.border;
  return (
    <View style={[styles.fieldWrap, style]}>
      <View style={[styles.field, { borderColor: line, backgroundColor: fill ?? c.card }]}>
        {Icon ? <Icon size={18} color={focused ? c.primary : c.muted} /> : null}
        <View style={styles.grow}>
          <Txt variant="tiny" color={focused ? c.accentText : c.muted}>
            {label}
          </Txt>
          <TextInput
            accessibilityLabel={label}
            placeholderTextColor={c.muted}
            secureTextEntry={secure && !shown}
            onFocus={(event) => {
              setFocused(true);
              onFocus?.(event);
            }}
            onBlur={(event) => {
              setFocused(false);
              onBlur?.(event);
            }}
            style={[styles.input, { color: c.text }]}
            {...props}
          />
        </View>
        {secure ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t(shown ? "Hide password" : "Show password")}
            hitSlop={8}
            onPress={() => setShown(!shown)}
            style={[styles.eye, { backgroundColor: c.subtle, borderColor: c.border }]}
          >
            <Toggle size={16} color={c.muted} />
          </Pressable>
        ) : null}
      </View>
      {error ? (
        <Txt variant="xs" color={c.danger}>
          {error}
        </Txt>
      ) : null}
    </View>
  );
}

/** A search box; `right` sits at its end. */
export function SearchBox({ icon: Icon, right, ...props }) {
  const { c } = useTheme();
  return (
    <View style={[styles.search, { backgroundColor: c.subtle, borderColor: c.border }]}>
      <Icon size={17} color={c.muted} />
      <TextInput
        accessibilityLabel={props.placeholder}
        placeholderTextColor={c.muted}
        returnKeyType="search"
        style={[styles.input, styles.grow, { color: c.text }]}
        {...props}
      />
      {right}
    </View>
  );
}

export function Chip({ label, active, onPress, icon: Icon }) {
  const { c } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={[
        styles.chip,
        { backgroundColor: active ? c.accentSubtle : c.subtle, borderColor: active ? c.primary : c.border },
      ]}
    >
      {Icon ? <Icon size={14} color={active ? c.text : c.muted} /> : null}
      <Txt variant="xs" weight={active ? 600 : 500}>
        {label}
      </Txt>
    </Pressable>
  );
}

export function Checkbox({ checked, onChange, label, children }) {
  const { c } = useTheme();
  return (
    <View style={styles.checkRow}>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityLabel={label}
        accessibilityState={{ checked }}
        aria-checked={checked}
        hitSlop={10}
        onPress={() => onChange(!checked)}
        style={[
          styles.check,
          { borderColor: checked ? c.primary : c.borderInput },
          checked && { backgroundColor: c.primary },
        ]}
      >
        {checked ? <Check size={13} strokeWidth={3} color={c.onPrimary} /> : null}
      </Pressable>
      {children}
    </View>
  );
}

/** A drop-down: the choices open in a panel over the screen. */
export function Select({ label, value, options, onChange, shown, fill, style }) {
  const { c } = useTheme();
  const [open, setOpen] = useState(false);
  const current = shown ?? options.find((option) => option.value === value)?.label ?? value;
  return (
    <View style={style}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={() => setOpen(true)}
        style={[styles.field, { borderColor: c.border, backgroundColor: fill ?? c.card }]}
      >
        <Txt variant="sm" weight={600} numberOfLines={1} style={styles.grow}>
          {current}
        </Txt>
        <ChevronDown size={16} color={c.muted} />
      </Pressable>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={[styles.overlay, { backgroundColor: c.overlay }]} onPress={() => setOpen(false)}>
          <View style={[styles.menu, { backgroundColor: c.popover, borderColor: c.border }]}>
            <ScrollView showsVerticalScrollIndicator={false}>
              {options.map((option) => (
                <Pressable
                  key={option.key ?? option.value}
                  accessibilityRole="button"
                  onPress={() => {
                    onChange(option.value);
                    setOpen(false);
                  }}
                  style={({ pressed }) => [styles.option, pressed && { backgroundColor: c.mutedSurface }]}
                >
                  <Txt variant="sm" style={styles.grow}>
                    {option.label}
                  </Txt>
                  {option.value === value ? <Check size={16} color={c.text} /> : null}
                </Pressable>
              ))}
            </ScrollView>
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}

export function Spinner() {
  const { c } = useTheme();
  return (
    <View style={styles.spinner}>
      <ActivityIndicator size="large" color={c.primary} />
    </View>
  );
}

export function ErrorAlert({ title, description, action, onPress }) {
  const { c } = useTheme();
  return (
    <View accessibilityRole="alert" style={[styles.alert, { borderColor: c.danger, backgroundColor: c.dangerSubtle }]}>
      <CircleAlert size={18} color={c.danger} />
      <View style={styles.alertBody}>
        {title ? (
          <Txt variant="sm" weight={600} color={c.danger}>
            {title}
          </Txt>
        ) : null}
        {description ? (
          <Txt variant="sm" color={c.danger}>
            {description}
          </Txt>
        ) : null}
        {action ? <Button title={action} variant="outline" size="sm" onPress={onPress} style={styles.retry} /> : null}
      </View>
    </View>
  );
}

/** A quiet box for "nothing here yet". */
export function Empty({ title, aside, children, action }) {
  const { c } = useTheme();
  return (
    <View style={[styles.empty, { borderColor: c.border, backgroundColor: c.subtle }]}>
      {title ? (
        <View style={styles.emptyHead}>
          <Txt variant="sm" weight={600} style={styles.shrink}>
            {title}
          </Txt>
          {aside ? (
            <Txt variant="xs" color={c.muted}>
              {aside}
            </Txt>
          ) : null}
        </View>
      ) : null}
      <Txt variant="sm" color={c.muted}>
        {children}
      </Txt>
      {action}
    </View>
  );
}

const styles = StyleSheet.create({
  grow: { flex: 1, minWidth: 0 },
  shrink: { flexShrink: 1 },
  dimmed: { opacity: 0.65 },
  button: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
  },
  arrowButton: {
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 16,
    minWidth: 180,
    minHeight: 44,
    borderRadius: 22,
    paddingLeft: 20,
    paddingRight: 5,
  },
  arrowCircle: { width: 34, height: 34, borderRadius: 17, alignItems: "center", justifyContent: "center" },
  card: { borderWidth: 1, borderRadius: 14, padding: 14, gap: 8 },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 3,
    borderWidth: 1,
    borderRadius: 99,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  fieldWrap: { gap: 4 },
  field: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minHeight: 56,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
  },
  input: {
    minWidth: 0,
    paddingVertical: 0,
    paddingHorizontal: 0,
    fontFamily: FONTS[500],
    fontSize: 15,
    height: 24,
    ...Platform.select({ web: { outlineStyle: "none" } }),
  },
  eye: { width: 36, height: 36, borderWidth: 1, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  search: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 48, borderWidth: 1, borderRadius: 12, paddingLeft: 14, paddingRight: 8 },
  chip: { borderWidth: 1, borderRadius: 99, paddingHorizontal: 12, minHeight: 32, flexDirection: "row", alignItems: "center", gap: 6 },
  checkRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  check: { width: 18, height: 18, borderWidth: 1, borderRadius: 5, alignItems: "center", justifyContent: "center" },
  overlay: { flex: 1, justifyContent: "center", alignItems: "center", padding: 24 },
  menu: { width: "100%", maxWidth: 340, maxHeight: "70%", borderWidth: 1, borderRadius: 14, padding: 6 },
  option: { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 44, paddingHorizontal: 10, borderRadius: 8 },
  spinner: { minHeight: 180, alignItems: "center", justifyContent: "center" },
  alert: { flexDirection: "row", gap: 10, borderWidth: 1, borderRadius: 12, padding: 12 },
  alertBody: { flex: 1, gap: 4 },
  retry: { alignSelf: "flex-start", marginTop: 6 },
  empty: { borderWidth: 1, borderRadius: 14, padding: 16, gap: 8 },
  emptyHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 12 },
});
