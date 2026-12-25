// The app's frame: the headers, the floating tab bar and the logo.
import { useState } from "react";
import { Image, KeyboardAvoidingView, Modal, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";
import {
  ArrowLeft,
  Bell,
  Check,
  FileText,
  Globe,
  House,
  LayoutDashboard,
  ListOrdered,
  Search,
  UserRound,
  X,
} from "lucide-react-native";

import { DOOR_PATH, MARK_PATH } from "../../frontend/src/lib/logoMark";
import { request } from "./api";
import { useAuth } from "./auth";
import { photo } from "./config";
import { LANGUAGES, useLanguage } from "./i18n";
import { isStaff } from "./manage/sections";
import { useTheme } from "./theme";
import { Spinner, Txt } from "./ui";
import { useData } from "./useData";

/** Shows one of the tabs, from anywhere in the app. */
export const openTab = (navigation, screen, params) => navigation.popTo("Tabs", { screen, params });

export const goBack = (navigation) => (navigation.canGoBack() ? navigation.goBack() : openTab(navigation, "Home"));

export const initials = (user) =>
  `${user?.first_name?.[0] ?? ""}${user?.last_name?.[0] ?? ""}`.toUpperCase() || "?";

/** The person's picture, or their initials, in a circle. */
export function Avatar({ user, size, fill, color, ring }) {
  const round = { width: size, height: size, borderRadius: size / 2 };
  return (
    <View style={[styles.avatar, round, { backgroundColor: fill, borderColor: ring ?? fill }]}>
      {!user ? (
        <UserRound size={17} color={color} />
      ) : user.img_url ? (
        <Image source={photo(user.img_url)} style={round} />
      ) : (
        <Txt variant={size > 40 ? "h3" : "xs"} weight={700} color={color}>
          {initials(user)}
        </Txt>
      )}
    </View>
  );
}

export function Logo({ size = 24 }) {
  const { c } = useTheme();
  return (
    <Svg width={(size * 103) / 166} height={size} viewBox="0 0 103 166">
      <Path fill={c.brandNavy} d={MARK_PATH} />
      <Path fill={c.orange} d={DOOR_PATH} />
    </Svg>
  );
}

export function Brand({ boxed = false }) {
  const { c } = useTheme();
  const name = { fontSize: 16, lineHeight: 22 };
  return (
    <View style={styles.brand}>
      {boxed ? (
        <View style={[styles.logoBox, { backgroundColor: c.card, borderColor: c.border }]}>
          <Logo size={24} />
        </View>
      ) : (
        <Logo size={24} />
      )}
      <Txt weight={700} color={c.brandNavy} style={name}>
        Hooy
        <Txt weight={700} color={c.orange} style={name}>
          Rent
        </Txt>
      </Txt>
    </View>
  );
}

/** A panel under the header that closes when touched outside. */
function Popover({ open, onClose, style, children }) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.fill} onPress={onClose}>
        <Pressable
          style={[styles.popover, { top: insets.top + 56, backgroundColor: c.popover, borderColor: c.border }, style]}
        >
          {children}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

export function LanguageMenu({ open, onClose }) {
  const { c } = useTheme();
  const { language, choose } = useLanguage();
  return (
    <Popover open={open} onClose={onClose} style={styles.languages}>
      {LANGUAGES.map(({ value, label }) => (
        <Pressable
          key={value}
          accessibilityRole="button"
          accessibilityState={{ selected: language === value }}
          onPress={() => {
            choose(value);
            onClose();
          }}
          style={({ pressed }) => [styles.choice, pressed && { backgroundColor: c.mutedSurface }]}
        >
          <Txt variant="sm" style={styles.grow}>
            {label}
          </Txt>
          {language === value ? <Check size={16} color={c.text} /> : null}
        </Pressable>
      ))}
    </Popover>
  );
}

function Tool({ icon: Icon, label, onPress, style, children }) {
  const { c } = useTheme();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} hitSlop={4} onPress={onPress} style={[styles.tool, style]}>
      <Icon size={17} color={c.text} />
      {children}
    </Pressable>
  );
}

const ago = (value) => {
  const minutes = Math.max(1, Math.round((Date.now() - new Date(value).getTime()) / 60000));
  if (minutes < 60) return `${minutes} min`;
  if (minutes < 1440) return `${Math.round(minutes / 60)} h`;
  return `${Math.round(minutes / 1440)} d`;
};

function Notifications() {
  const { c } = useTheme();
  const { t } = useLanguage();
  const { user } = useAuth();
  const unread = useData(user ? "/api/notifications/unread-count" : null);
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState(null);
  const count = unread.data?.count ?? 0;

  const show = async () => {
    setOpen(true);
    setItems(null);
    try {
      const list = await request("/api/notifications");
      setItems(Array.isArray(list) ? list : []);
      // As on the website, opening the list marks everything as read.
      if (count > 0) {
        await request("/api/notifications/seen", { method: "PUT", body: { all: true } });
        unread.reload();
      }
    } catch {
      setItems((current) => current ?? []);
    }
  };

  // Gone from the list at once; back again if the server could not remove it.
  const remove = async (item) => {
    setItems((current) => current?.filter((one) => one.id !== item.id) ?? current);
    try {
      await request(`/api/notifications/${item.id}`, { method: "DELETE" });
    } catch {
      setItems((current) => (current ? [...current, item].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))) : current));
    }
  };

  return (
    <>
      <Tool icon={Bell} label={t("Notifications")} onPress={show} style={[styles.bell, { backgroundColor: c.card }]}>
        {count > 0 ? <View style={[styles.dot, { backgroundColor: c.primary }]} /> : null}
      </Tool>
      <Popover open={open} onClose={() => setOpen(false)} style={styles.notices}>
        <View style={[styles.noticeHead, { borderBottomColor: c.border }]}>
          <Txt variant="sm" weight={600}>
            {t("Notifications")}
          </Txt>
        </View>
        {!items ? (
          <Spinner />
        ) : (
          <ScrollView style={styles.noticeList} showsVerticalScrollIndicator={false}>
            {items.length === 0 ? (
              <Txt variant="sm" color={c.muted} center style={styles.noticeEmpty}>
                {t("No notifications yet.")}
              </Txt>
            ) : (
              items.map((item) => (
                <View key={item.id} style={[styles.notice, !item.seen && { backgroundColor: c.mutedSurface }]}>
                  <View style={styles.noticeText}>
                    <Txt variant="sm">{item.message}</Txt>
                    <Txt variant="xs" color={c.muted}>
                      {ago(item.createdAt)}
                    </Txt>
                  </View>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={t("Remove notification")}
                    hitSlop={10}
                    onPress={() => remove(item)}
                    style={({ pressed }) => [styles.noticeRemove, pressed && { backgroundColor: c.border }]}
                  >
                    <X size={16} color={c.muted} />
                  </Pressable>
                </View>
              ))
            )}
          </ScrollView>
        )}
      </Popover>
    </>
  );
}

function Bar({ children, line = true, style }) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View
      style={[
        styles.bar,
        { paddingTop: insets.top, height: 60 + insets.top, borderBottomColor: line ? c.border : "transparent" },
        style,
      ]}
    >
      {children}
    </View>
  );
}

/** Logo, language, notifications and the person's initials. */
export function TopBar() {
  const { c, dark } = useTheme();
  const { t } = useLanguage();
  const { user } = useAuth();
  const navigation = useNavigation();
  const [languages, setLanguages] = useState(false);
  return (
    <Bar>
      <Pressable accessibilityRole="button" accessibilityLabel="HooyRent" onPress={() => openTab(navigation, "Home")}>
        <Brand />
      </Pressable>
      <View style={styles.right}>
        <View style={[styles.tools, { backgroundColor: c.subtle, borderColor: c.border }]}>
          <Tool icon={Globe} label={t("Change language")} onPress={() => setLanguages(true)} />
          {user ? <Notifications /> : null}
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t(user ? "Profile" : "Log in")}
          onPress={() => (user ? openTab(navigation, "Profile") : navigation.navigate("Login"))}
        >
          <Avatar user={user} size={38} fill={dark ? c.card : c.avatar} color={c.white} ring={c.primary} />
        </Pressable>
      </View>
      <LanguageMenu open={languages} onClose={() => setLanguages(false)} />
    </Bar>
  );
}

/** The page's name, large, at the left: for a tab that says what it is instead of showing the logo. */
export function TitleBar({ title }) {
  return (
    <Bar line={false} style={styles.titleBar}>
      <Txt variant="h1" numberOfLines={1}>
        {title}
      </Txt>
    </Bar>
  );
}

/** "Back" on the left and the page's name in the middle. */
export function BackBar({ title, label, onBack }) {
  const { c } = useTheme();
  const { t } = useLanguage();
  const navigation = useNavigation();
  return (
    <Bar>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label ?? t("Back")}
        hitSlop={10}
        onPress={onBack ?? (() => goBack(navigation))}
        style={styles.side}
      >
        <ArrowLeft size={18} color={c.text} />
        <Txt variant="sm" weight={600} numberOfLines={1}>
          {label ?? t("Back")}
        </Txt>
      </Pressable>
      <Txt weight={700} numberOfLines={1} center style={styles.title}>
        {title}
      </Txt>
      <View style={styles.side} />
    </Bar>
  );
}

/**
 * One page: a header, what scrolls under it, and anything fixed to the bottom. `inset` keeps the
 * end clear of the phone's own buttons on pages that have no tab bar.
 */
export function Screen({ header, bottom, inset = false, background, refreshing, onRefresh, children }) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.fill, { backgroundColor: background ?? c.background }]}>
      {header}
      <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[styles.content, inset && !bottom && { paddingBottom: insets.bottom }]}
          refreshControl={
            onRefresh ? <RefreshControl refreshing={Boolean(refreshing)} onRefresh={onRefresh} /> : undefined
          }
        >
          {children}
        </ScrollView>
        {bottom ? (
          <View style={[styles.bottom, { borderTopColor: c.border, paddingBottom: 12 + insets.bottom }]}>{bottom}</View>
        ) : null}
      </KeyboardAvoidingView>
    </View>
  );
}

const TABS = {
  Home: [House, "Home"],
  Listings: [Search, "Browse"],
  Queue: [ListOrdered, "Queue"],
  Requests: [FileText, "Requests"],
  Manage: [LayoutDashboard, "Dashboard"],
  Profile: [UserRound, "Profile"],
};

export function TabBar({ state, navigation }) {
  const { c } = useTheme();
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  // Tenants and visitors have their queue and requests; everyone else has a dashboard.
  const hidden = isStaff(user) ? ["Queue", "Requests"] : ["Manage"];
  const current = state.routes[state.index].key;
  return (
    <View style={[styles.tabArea, { backgroundColor: c.background, paddingBottom: Math.max(insets.bottom, 10) }]}>
      <View style={[styles.tabBar, { backgroundColor: c.card, borderColor: c.border }]}>
        {state.routes.filter((route) => !hidden.includes(route.name)).map((route) => {
          const [Icon, label] = TABS[route.name];
          const active = current === route.key;
          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityLabel={t(label)}
              accessibilityState={{ selected: active }}
              aria-selected={active}
              onPress={() => {
                const event = navigation.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
                if (!active && !event.defaultPrevented) navigation.navigate(route.name);
              }}
              style={[styles.tab, active && [styles.tabActive, { backgroundColor: c.primary }]]}
            >
              <Icon size={19} color={active ? c.onPrimary : c.muted} />
              {active ? (
                <Txt variant="xs" weight={700} color={c.onPrimary} numberOfLines={1}>
                  {t(label)}
                </Txt>
              ) : null}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  grow: { flex: 1 },
  content: { flexGrow: 1 },
  brand: { flexDirection: "row", alignItems: "center", gap: 6 },
  logoBox: { width: 40, height: 40, borderRadius: 12, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  titleBar: { justifyContent: "flex-start" },
  bar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    gap: 8,
  },
  right: { flexDirection: "row", alignItems: "center", gap: 8 },
  tools: { flexDirection: "row", alignItems: "center", gap: 2, borderWidth: 1, borderRadius: 99, padding: 3 },
  tool: { width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  bell: { marginLeft: 2 },
  dot: { position: "absolute", top: 6, right: 7, width: 8, height: 8, borderRadius: 4 },
  avatar: { borderWidth: 2, alignItems: "center", justifyContent: "center", overflow: "hidden" },
  side: { flexDirection: "row", alignItems: "center", gap: 6, width: 88 },
  title: { flex: 1 },
  popover: { position: "absolute", borderWidth: 1, borderRadius: 14, overflow: "hidden" },
  languages: { right: 16, minWidth: 170, padding: 6 },
  choice: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 40, paddingHorizontal: 10, borderRadius: 8 },
  notices: { left: 16, right: 16 },
  noticeHead: { padding: 12, borderBottomWidth: 1 },
  noticeList: { maxHeight: 320 },
  noticeEmpty: { paddingVertical: 32 },
  notice: { flexDirection: "row", alignItems: "flex-start", gap: 8, paddingHorizontal: 12, paddingVertical: 10 },
  noticeText: { flex: 1, gap: 4 },
  noticeRemove: { width: 28, height: 28, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  bottom: { borderTopWidth: 1, paddingHorizontal: 16, paddingTop: 12, gap: 8 },
  tabArea: { paddingHorizontal: 12, paddingTop: 8 },
  tabBar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", borderWidth: 1, borderRadius: 30, padding: 6 },
  tab: { minWidth: 46, height: 44, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, borderRadius: 22 },
  tabActive: { paddingHorizontal: 16 },
});
