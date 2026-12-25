// The signed-in tenant's pages: queue, rental requests, profile, dashboard and password.
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import * as Updates from "expo-updates";
import {
  ArrowRight,
  Camera,
  Check,
  ChevronRight,
  Globe,
  Image as Pictures,
  Info,
  LayoutDashboard,
  Lock,
  LogOut,
  Mail,
  MessageCircle,
  Phone,
  Plus,
  Search,
  ShieldCheck,
  X,
} from "lucide-react-native";

import { COUNTRIES, DEFAULT_DIAL_CODE, getCountryFlag } from "../../../frontend/src/data/countries";
import { request, upload } from "../api";
import { useAuth } from "../auth";
import { pickPicture } from "../device";
import { useFeedback } from "../feedback";
import { LANGUAGES, useLanguage } from "../i18n";
import { Avatar, BackBar, LanguageMenu, openTab, Screen, TitleBar, TopBar } from "../layout";
import { formatPrice, ListingImage } from "../listings";
import { isStaff } from "../manage/sections";
import { useTheme } from "../theme";
import { Badge, Button, Card, Empty, ErrorAlert, Field, SearchBox, Select, Spinner, StatusBadge, Txt } from "../ui";
import { UpdateButton } from "../updates";
import { useData } from "../useData";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const day = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  return `${String(date.getDate()).padStart(2, "0")} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
};

const OPEN = ["pending", "under_review"];

/** Says that the home of an entry has gone to someone, unless it went to this person. */
function Rented({ entry }) {
  const { c } = useTheme();
  const { t } = useLanguage();
  if (entry.RequestProperty?.status !== "rented" || entry.status === "accepted") return null;
  return (
    <Txt variant="xs" weight={600} color={c.info}>
      {t("This home has been rented.")}
    </Txt>
  );
}

/** The home's photograph, small, at the left of a queue or request entry. */
function Thumb({ entry }) {
  return <ListingImage uri={entry.RequestProperty?.cover} style={styles.thumb} />;
}

/** A page with a header; a visitor who is not signed in is offered a way to log in. */
function AccountPage({ header, inset, state, navigation, children }) {
  const { t } = useLanguage();
  const { user } = useAuth();
  return (
    <Screen header={header} inset={inset} refreshing={state?.loading && Boolean(state.data)} onRefresh={state?.reload}>
      <View style={styles.page}>
        {!user ? (
          <Empty
            title={t("Log in")}
            action={
              <View style={styles.pair}>
                <Button title={t("Log in")} onPress={() => navigation.navigate("Login")} style={styles.grow} />
                <Button
                  title={t("Sign up")}
                  variant="outline"
                  onPress={() => navigation.navigate("Signup")}
                  style={styles.grow}
                />
              </View>
            }
          >
            {t("Log in to see your queue and requests.")}
          </Empty>
        ) : state?.error ? (
          <ErrorAlert description={t(state.error)} action={t("Try again")} onPress={state.reload} />
        ) : state && !state.data ? (
          <Spinner />
        ) : (
          children
        )}
      </View>
    </Screen>
  );
}

/** Leaving a queue, after asking. */
function useLeave(reload) {
  const { t } = useLanguage();
  const { confirm, toast } = useFeedback();
  return async (entry) => {
    const title = entry.RequestProperty?.title;
    const agreed = await confirm({
      title: t("Leave this queue?"),
      message: title ? t(`You will lose your place in the queue for ${title}.`) : "",
      confirmText: t("Leave queue"),
    });
    if (!agreed) return;
    try {
      const result = await request("/api/queue/leave", { method: "POST", body: { id: entry.id } });
      toast(t(result?.message || "Left queue"), { type: "success" });
    } catch (e) {
      toast(t("Could not leave queue"), { type: "error", description: t(e.message) });
    }
    reload();
  };
}

/** Takes a finished request off the tenant's own list, after asking. The landlord keeps it. */
function useHide(reload) {
  const { t } = useLanguage();
  const { confirm, toast } = useFeedback();
  return async (entry) => {
    const agreed = await confirm({
      title: t("Remove from your list?"),
      message: t("It will no longer show in your rental requests."),
      confirmText: t("Remove"),
    });
    if (!agreed) return;
    try {
      const result = await request("/api/rental-requests/hide", { method: "PUT", body: { id: entry.id } });
      toast(t(result?.message || "Removed from your list"), { type: "success" });
    } catch (e) {
      toast(t("That did not work"), { type: "error", description: t(e.message) });
    }
    reload();
  };
}

/** Opens the home of a queue entry, when it still has one. */
const viewer = (navigation, entry) =>
  entry.RequestProperty?.id ? () => navigation.navigate("Property", { id: entry.RequestProperty.id }) : undefined;

function Fact({ label, children }) {
  const { c } = useTheme();
  return (
    <View style={styles.grow}>
      <Txt variant="tiny" color={c.muted}>
        {label}
      </Txt>
      {children}
    </View>
  );
}

export function QueueScreen({ navigation }) {
  const { c } = useTheme();
  const { t } = useLanguage();
  const { user } = useAuth();
  const state = useData(user ? "/api/queue/my" : null);
  const leave = useLeave(state.reload);
  const max = state.data?.max ?? 5;
  const entries = state.data?.queue ?? [];
  const browse = () => openTab(navigation, "Listings");

  return (
    <AccountPage header={<TopBar />} state={user ? state : null} navigation={navigation}>
      <View style={styles.head}>
        <Txt variant="h1">{t("Queue")}</Txt>
        <Badge tone="accent" label={t(`${state.data?.total ?? 0} of ${max} slots used`)} style={styles.middle} />
      </View>
      {entries.map((entry) => (
        <Card key={entry.id} onPress={viewer(navigation, entry)} label={entry.RequestProperty?.title}>
          <View style={styles.entryTop}>
            <Thumb entry={entry} />
            <View style={[styles.grow, styles.entryText]}>
              <View style={styles.titleRow}>
                <Txt variant="sm" weight={600} style={styles.grow}>
                  {entry.RequestProperty?.title ?? "—"}
                </Txt>
                <StatusBadge value={entry.status} />
              </View>
              <Txt variant="xs" color={c.muted}>
                {entry.RequestProperty?.city ?? "—"}
              </Txt>
              <Rented entry={entry} />
            </View>
          </View>
          <View style={[styles.facts, { borderTopColor: c.border }]}>
            <Fact label={t("Position")}>
              <Txt weight={700}>#{entry.queue_position}</Txt>
            </Fact>
            <Fact label={t("Expires")}>
              <Txt variant="sm" weight={600}>
                {day(entry.expires_at)}
              </Txt>
            </Fact>
          </View>
          {entry.review_notes ? <Txt variant="sm">{entry.review_notes}</Txt> : null}
          {OPEN.includes(entry.status) ? (
            <Button title={t("Leave queue")} variant="softDanger" size="default" onPress={() => leave(entry)} />
          ) : null}
        </Card>
      ))}
      {entries.length ? null : (
        <Empty
          title={t("No active queues")}
          aside={t(`0 of ${max} slots used`)}
          action={<Button title={t("Browse homes")} variant="outline" size="default" onPress={browse} />}
        >
          {t("When you have no active queues, browse verified homes to claim your first-come spot.")}
        </Empty>
      )}
    </AccountPage>
  );
}

export function RequestsScreen({ navigation }) {
  const { c } = useTheme();
  const { t } = useLanguage();
  const { user } = useAuth();
  const state = useData(user ? "/api/rental-requests" : null);
  const leave = useLeave(state.reload);
  const hide = useHide(state.reload);
  const [text, setText] = useState("");
  const all = Array.isArray(state.data) ? state.data : [];
  const words = text.trim().toLowerCase();
  const entries = all.filter((entry) =>
    `${entry.RequestProperty?.title ?? ""} ${entry.RequestProperty?.city ?? ""} ${entry.status}`
      .toLowerCase()
      .includes(words),
  );

  return (
    <AccountPage header={<TopBar />} state={user ? state : null} navigation={navigation}>
      <Txt variant="h1">{t("Rental Requests")}</Txt>
      <SearchBox
        icon={Search}
        placeholder={t("Search requests by home or city...")}
        value={text}
        onChangeText={setText}
      />
      {entries.map((entry) => (
        <Card key={entry.id} onPress={viewer(navigation, entry)} label={entry.RequestProperty?.title}>
          <View style={styles.entryTop}>
            <Thumb entry={entry} />
            <View style={[styles.grow, styles.entryText]}>
              <View style={styles.titleRow}>
                <Txt variant="sm" weight={600} style={styles.grow}>
                  {entry.RequestProperty?.title ?? "—"}
                </Txt>
                <StatusBadge value={entry.status} />
                {OPEN.includes(entry.status) ? null : (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={t("Remove from your list")}
                    hitSlop={10}
                    onPress={() => hide(entry)}
                    style={({ pressed }) => [styles.remove, pressed && { backgroundColor: c.border }]}
                  >
                    <X size={16} color={c.muted} />
                  </Pressable>
                )}
              </View>
              <View style={styles.spread}>
                <Txt variant="xs" color={c.muted} style={styles.grow}>
                  {entry.RequestProperty?.city ?? "—"} · {t("Queue #")}
                  {entry.queue_position}
                </Txt>
                <Txt variant="xs" color={c.muted}>
                  {day(entry.createdAt)}
                </Txt>
              </View>
              <Rented entry={entry} />
            </View>
          </View>
          {entry.review_notes ? <Txt variant="sm">{entry.review_notes}</Txt> : null}
          {OPEN.includes(entry.status) ? (
            <Txt
              variant="xs"
              weight={600}
              color={c.danger}
              accessibilityRole="button"
              onPress={() => leave(entry)}
              style={styles.leave}
            >
              {t("Leave queue")}
            </Txt>
          ) : null}
        </Card>
      ))}
      {entries.length ? null : <Empty>{t("No rental requests yet.")}</Empty>}
    </AccountPage>
  );
}

/** A row of settings: an icon, its name, and what it is now or an arrow. */
function Line({ icon: Icon, label, value, onPress, first }) {
  const { c } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.line,
        !first && { borderTopWidth: 1, borderTopColor: c.border },
        pressed && { backgroundColor: c.mutedSurface },
      ]}
    >
      {Icon ? <Icon size={17} color={c.muted} /> : null}
      <Txt variant="sm" weight={600} style={styles.grow}>
        {label}
      </Txt>
      {value !== undefined ? (
        <Txt variant="xs" color={c.muted} numberOfLines={1}>
          {value}
        </Txt>
      ) : null}
      <ChevronRight size={16} color={c.muted} />
    </Pressable>
  );
}

/** A row of account details: an icon, the name small above what it says, and a button on the right. */
function Detail({ icon: Icon, label, value, muted, action, first, children }) {
  const { c } = useTheme();
  return (
    <View style={[styles.detail, !first && { borderTopWidth: 1, borderTopColor: c.border }]}>
      <View style={styles.detailRow}>
        <Icon size={17} color={c.muted} />
        <View style={styles.grow}>
          <Txt variant="xs" color={c.muted}>
            {label}
          </Txt>
          <Txt variant="sm" weight={muted ? 400 : 600} color={muted ? c.muted : c.text} numberOfLines={1}>
            {value}
          </Txt>
        </View>
        {action}
      </View>
      {children}
    </View>
  );
}

/** Splits "+251912345678" into its dial code and the digits after it, as the website does. */
const splitPhone = (value) => {
  const raw = String(value ?? "").trim();
  if (!raw) return { dialCode: DEFAULT_DIAL_CODE, number: "" };
  const normalized = raw.startsWith("+") ? raw : `+${raw.replace(/\D/g, "")}`;
  const country = [...COUNTRIES]
    .sort((a, b) => b.dialCode.length - a.dialCode.length)
    .find((one) => normalized.startsWith(one.dialCode));
  return {
    dialCode: country?.dialCode ?? DEFAULT_DIAL_CODE,
    number: normalized.slice(country ? country.dialCode.length : 0).replace(/\D/g, ""),
  };
};

/** The phone number: "Not added yet" with a button to add it, or the number with a button to change it. */
function PhoneDetail({ user }) {
  const { c } = useTheme();
  const { t } = useLanguage();
  const { reload } = useAuth();
  const { toast } = useFeedback();
  const [editing, setEditing] = useState(false);
  const [dialCode, setDialCode] = useState(DEFAULT_DIAL_CODE);
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const start = () => {
    const parts = splitPhone(user.phone);
    setDialCode(parts.dialCode);
    setPhone(parts.number);
    setError("");
    setEditing(true);
  };

  const save = async () => {
    const digits = phone.replace(/\D/g, "");
    if (!digits) return setError(t("Phone number is required"));
    setBusy(true);
    try {
      await request("/api/users/profile/update", { method: "PUT", body: { id: user.id, phone: `${dialCode}${digits}` } });
      await reload();
      toast(t("Phone number saved"), { type: "success" });
      setEditing(false);
    } catch (e) {
      toast(t("Could not save the phone number"), { type: "error", description: t(e.message) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Detail
      icon={Phone}
      label={t("Phone")}
      value={user.phone || t("Not added yet")}
      muted={!user.phone}
      action={
        editing ? null : (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t(user.phone ? "Edit" : "Add")}
            onPress={start}
            style={[styles.add, user.phone ? { borderColor: c.border, borderWidth: 1 } : { backgroundColor: c.primary }]}
          >
            {user.phone ? null : <Plus size={13} color={c.onPrimary} />}
            <Txt variant="xs" weight={700} color={user.phone ? c.text : c.onPrimary}>
              {t(user.phone ? "Edit" : "Add")}
            </Txt>
          </Pressable>
        )
      }
    >
      {editing ? (
        <View style={styles.phoneForm}>
          <View style={styles.pair}>
            <Select
              label={t("Country code")}
              value={dialCode}
              onChange={setDialCode}
              shown={`${getCountryFlag(COUNTRIES.find((country) => country.dialCode === dialCode)?.code)} ${dialCode}`}
              options={COUNTRIES.map((country) => ({
                key: country.code,
                value: country.dialCode,
                label: `${getCountryFlag(country.code)} ${t(country.name)} ${country.dialCode}`,
              }))}
              style={styles.dial}
            />
            <Field
              label={t("Phone number")}
              placeholder={t("Phone number")}
              keyboardType="phone-pad"
              value={phone}
              onChangeText={(value) => {
                setPhone(value);
                setError("");
              }}
              error={error}
              style={styles.grow}
            />
          </View>
          <View style={styles.pair}>
            <Button title={t("Save")} size="sm" busy={busy} onPress={save} style={styles.grow} />
            <Button title={t("Cancel")} size="sm" variant="outline" disabled={busy} onPress={() => setEditing(false)} style={styles.grow} />
          </View>
        </View>
      ) : null}
    </Detail>
  );
}

/** A small label with a dot or an icon in front of it. */
function Pill({ label, dot, icon: Icon }) {
  const { c } = useTheme();
  return (
    <View style={[styles.pill, { backgroundColor: c.subtle, borderColor: c.border }]}>
      {dot ? <View style={[styles.dot, { backgroundColor: dot }]} /> : null}
      {Icon ? <Icon size={12} color={c.text} /> : null}
      <Txt variant="tiny" weight={600}>
        {label}
      </Txt>
    </View>
  );
}

/** The picture at the top of the profile; touching it offers a new one. */
function ProfilePhoto({ user }) {
  const { c } = useTheme();
  const { t } = useLanguage();
  const { reload } = useAuth();
  const { toast } = useFeedback();
  const [busy, setBusy] = useState(false);

  const change = async (from) => {
    setBusy(true);
    try {
      const picked = await pickPicture(from);
      if (picked?.denied) {
        toast(t("The camera is not allowed. Allow it in the phone's settings."), { type: "error" });
      } else if (picked) {
        const { asset } = picked;
        const form = new FormData();
        form.append("id", String(user.id));
        // The browser preview hands over a File; the phone, where the picture is.
        form.append(
          "file",
          asset.file ?? { uri: asset.uri, name: asset.fileName ?? "profile.jpg", type: asset.mimeType ?? "image/jpeg" },
        );
        await upload("/api/users/profile/update", form);
        await reload();
        toast(t("Profile picture updated"), { type: "success" });
      }
    } catch (e) {
      toast(t("Could not change the picture"), { type: "error", description: t(e.message) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card style={styles.identity}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t("Change photo")}
        disabled={busy}
        onPress={() => change("library")}
      >
        <Avatar user={user} size={76} fill={c.avatar} color={c.onAvatar} ring={c.primary} />
        <View style={[styles.cameraDot, { backgroundColor: c.primary, borderColor: c.card }]}>
          <Camera size={12} color={c.onPrimary} />
        </View>
      </Pressable>
      <View style={styles.who}>
        <Txt variant="h3" center>
          {[user.first_name, user.last_name].filter(Boolean).join(" ")}
        </Txt>
        {user.email ? (
          <Txt variant="xs" color={c.muted} center>
            {user.email}
          </Txt>
        ) : null}
      </View>
      <View style={styles.badges}>
        {user.role ? <Badge tone="accent" label={t(user.role)} /> : null}
        <Pill label={t(user.active === false ? "Inactive" : "Active")} dot={user.active === false ? c.danger : c.success} />
        {user.confirmed ? <Pill label={t("Confirmed")} icon={Check} /> : null}
      </View>
      <View style={styles.buttons}>
        <Button title={t("Take photo")} icon={Camera} variant="outline" size="sm" busy={busy} onPress={() => change("camera")} style={styles.grow} />
        <Button
          title={t("Choose photo")}
          icon={Pictures}
          variant="outline"
          size="sm"
          disabled={busy}
          onPress={() => change("library")}
          style={styles.grow}
        />
      </View>
    </Card>
  );
}

/** Which version is running, so that a change that arrived without reinstalling can be seen. */
function AppVersion() {
  const { c } = useTheme();
  const { t } = useLanguage();
  // Off in development and in a browser, where there is nothing to report.
  if (!Updates.isEnabled || !Updates.runtimeVersion) return null;
  const at = Updates.isEmbeddedLaunch ? null : Updates.createdAt;
  const time = at ? `${day(at)}, ${String(at.getHours()).padStart(2, "0")}:${String(at.getMinutes()).padStart(2, "0")}` : "";
  return (
    <View>
      <Txt variant="xs" color={c.muted}>
        {t(`App version ${Updates.runtimeVersion}`)}
      </Txt>
      {time ? (
        <Txt variant="xs" weight={600} color={c.muted}>
          {t(`Last app update: ${time}`)}
        </Txt>
      ) : null}
    </View>
  );
}

export function ProfileScreen({ navigation }) {
  const { c } = useTheme();
  const { t, language } = useLanguage();
  const { user, logout } = useAuth();
  const [languages, setLanguages] = useState(false);

  const staff = isStaff(user);
  const about = !staff
    ? "Your queue and requests"
    : user?.role === "Landlord"
      ? "Manage your listings and requests"
      : "Your figures and lists";

  return (
    <Screen header={<TitleBar title={t("Profile")} />}>
      <View style={styles.page}>
        {user ? (
          <>
            <ProfilePhoto user={user} />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t(staff ? "Open Dashboard" : "Open Tenant Dashboard")}
              onPress={() => (staff ? openTab(navigation, "Manage") : navigation.navigate("Dashboard"))}
              style={({ pressed }) => [styles.dashboard, { backgroundColor: c.primary }, pressed && styles.dimmed]}
            >
              <View style={[styles.dashboardIcon, { backgroundColor: c.onPrimary }]}>
                <LayoutDashboard size={18} color={c.primary} />
              </View>
              <View style={styles.grow}>
                <Txt variant="sm" weight={700} color={c.onPrimary}>
                  {t(staff ? "Open Dashboard" : "Open Tenant Dashboard")}
                </Txt>
                <Txt variant="xs" color={c.onPrimary}>
                  {t(about)}
                </Txt>
              </View>
              <View style={[styles.dashboardIcon, styles.round, { backgroundColor: c.onPrimary }]}>
                <ArrowRight size={16} color={c.white} />
              </View>
            </Pressable>
            <Txt variant="tiny" weight={700} color={c.muted} style={styles.caps}>
              {t("Account details")}
            </Txt>
            <Card style={styles.list}>
              <Detail first icon={Mail} label={t("Email")} value={user.email || "—"} />
              <PhoneDetail user={user} />
            </Card>
          </>
        ) : (
          <Empty
            title={t("Log in")}
            action={
              <View style={styles.pair}>
                <Button title={t("Log in")} onPress={() => navigation.navigate("Login")} style={styles.grow} />
                <Button
                  title={t("Sign up")}
                  variant="outline"
                  onPress={() => navigation.navigate("Signup")}
                  style={styles.grow}
                />
              </View>
            }
          >
            {t("Log in to see your queue and requests.")}
          </Empty>
        )}

        <Txt variant="tiny" weight={700} color={c.muted} style={styles.caps}>
          {t("Settings")}
        </Txt>
        <Card style={styles.list}>
          {user ? (
            <Line first icon={Lock} label={t("Change password")} onPress={() => navigation.navigate("Password")} />
          ) : null}
          <Line
            first={!user}
            icon={Globe}
            label={t("Language")}
            value={LANGUAGES.find((item) => item.value === language)?.label}
            onPress={() => setLanguages(true)}
          />
          <Line icon={Info} label={t("About")} onPress={() => navigation.navigate("About")} />
          <Line icon={MessageCircle} label={t("Contact")} onPress={() => navigation.navigate("Contact")} />
          <Line icon={ShieldCheck} label={t("Privacy & Terms")} onPress={() => navigation.navigate("Privacy")} />
        </Card>

        <UpdateButton />
        {user ? <Button title={t("Log out")} variant="outlineDanger" icon={LogOut} onPress={logout} /> : null}
        <AppVersion />
      </View>
      <LanguageMenu open={languages} onClose={() => setLanguages(false)} />
    </Screen>
  );
}

const amounts = (map) =>
  Object.entries(map ?? {})
    .filter(([, value]) => Number(value) > 0)
    .map(([currency, value]) => formatPrice(value, currency));

function Figure({ label, value, color }) {
  const { c } = useTheme();
  return (
    <Card style={styles.figure}>
      <Txt variant="xs" color={c.muted}>
        {label}
      </Txt>
      <Txt variant="stat" color={color} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Txt>
    </Card>
  );
}

export function DashboardScreen({ navigation }) {
  const { c } = useTheme();
  const { t } = useLanguage();
  const { user } = useAuth();
  const state = useData(user ? "/api/dashboard/overview" : null);
  const finance = state.data?.scope === "tenant" ? state.data.finance : null;
  const requests = finance?.requests ?? {};
  const leases = finance?.leases ?? {};
  const rent = amounts(leases.monthly_rent_by_currency);

  const header = (
    <BackBar title={t("Dashboard")} label={t("Profile")} onBack={() => openTab(navigation, "Profile")} />
  );

  return (
    <AccountPage header={header} inset state={user ? state : null} navigation={navigation}>
      <View>
        <Txt variant="h2">
          {t("Welcome back,")} {user?.first_name}
        </Txt>
        <Txt variant="xs" color={c.muted}>
          {t("Here is a summary of your queue activity and leases.")}
        </Txt>
      </View>
      {finance ? (
        <>
          <View style={styles.pair}>
            <Figure label={t("In queue")} value={requests.active_queue ?? 0} />
            <Figure label={t("Accepted")} value={requests.accepted ?? 0} color={c.success} />
          </View>
          <View style={styles.pair}>
            <Figure label={t("Monthly rent")} value={rent[0] ?? "0 ETB"} />
            <Figure label={t("Cancelled")} value={requests.cancelled ?? 0} color={c.muted} />
          </View>

          <Txt variant="h3">{t("Breakdown of requests")}</Txt>
          <Card style={styles.list}>
            {[
              ["Pending", requests.pending, "warning"],
              ["Under review", requests.under_review, "info"],
              ["Accepted", requests.accepted, "success"],
              ["Rejected", requests.rejected, "danger"],
            ].map(([label, value, tone], index) => (
              <View key={label} style={[styles.line, index > 0 && { borderTopWidth: 1, borderTopColor: c.border }]}>
                <Txt variant="sm" style={styles.grow}>
                  {t(label)}
                </Txt>
                <Badge solid tone={tone} label={String(value ?? 0)} style={styles.middle} />
              </View>
            ))}
          </Card>

          <Txt variant="h3">{t("Accepted leases")}</Txt>
          {leases.items?.length ? (
            leases.items.map((item) => (
              <Card key={item.request_id}>
                <View style={styles.titleRow}>
                  <View style={styles.grow}>
                    <Txt variant="sm" weight={600}>
                      {item.title}
                    </Txt>
                    <Txt variant="xs" color={c.muted}>
                      {item.city || "—"}
                    </Txt>
                  </View>
                  <StatusBadge value="accepted" />
                </View>
                <View style={[styles.lease, { borderTopColor: c.border }]}>
                  <Txt variant="price" style={styles.grow}>
                    {formatPrice(item.price, item.currency)} {t("/ mo")}
                  </Txt>
                  {item.property_id ? (
                    <Txt
                      variant="xs"
                      weight={600}
                      accessibilityRole="link"
                      onPress={() => navigation.navigate("Property", { id: item.property_id })}
                      style={styles.underline}
                    >
                      {t("View home")}
                    </Txt>
                  ) : null}
                </View>
              </Card>
            ))
          ) : (
            <Empty>{t("No accepted leases yet")}</Empty>
          )}
        </>
      ) : null}
    </AccountPage>
  );
}

const EMPTY = { old_password: "", password: "", confirm: "" };

export function PasswordScreen({ navigation }) {
  const { c } = useTheme();
  const { t } = useLanguage();
  const { user } = useAuth();
  const { toast } = useFeedback();
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const field = (name, label, placeholder) => (
    <Field
      label={t(label)}
      placeholder={t(placeholder)}
      icon={Lock}
      secure
      value={form[name]}
      error={errors[name] ? t(errors[name]) : undefined}
      onChangeText={(value) => {
        setForm((current) => ({ ...current, [name]: value }));
        setErrors((current) => ({ ...current, [name]: undefined }));
      }}
    />
  );

  const submit = async () => {
    const found = {};
    if (!form.old_password) found.old_password = "This field is required.";
    if (form.password.length < 6) found.password = "Password must be at least 6 characters.";
    else if (form.password !== form.confirm) found.confirm = "Passwords do not match.";
    setErrors(found);
    if (Object.keys(found).length) return;
    setBusy(true);
    try {
      const result = await request("/api/users/profile/update", {
        method: "PUT",
        body: { id: user.id, old_password: form.old_password, password: form.password },
      });
      toast(t(result?.message || "Password updated successfully"), { type: "success" });
      setForm(EMPTY);
    } catch (e) {
      toast(t("Could not change password"), { type: "error", description: t(e.message) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <AccountPage header={<BackBar title={t("Change password")} />} inset navigation={navigation}>
      <Txt variant="sm" color={c.muted}>
        {t("Use a strong password you do not reuse elsewhere.")}
      </Txt>
      {field("old_password", "Current Password", "Enter current password")}
      {field("password", "New Password", "At least 6 characters")}
      {field("confirm", "Confirm New Password", "Re-enter new password")}
      <Button title={t("Update Password")} busy={busy} onPress={submit} />
    </AccountPage>
  );
}

const styles = StyleSheet.create({
  remove: { width: 26, height: 26, marginTop: -2, marginRight: -4, borderRadius: 13, alignItems: "center", justifyContent: "center" },
  grow: { flex: 1 },
  dimmed: { opacity: 0.65 },
  middle: { alignSelf: "center" },
  underline: { textDecorationLine: "underline" },
  page: { padding: 16, gap: 12 },
  pair: { flexDirection: "row", gap: 10 },
  head: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 12 },
  titleRow: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
  entryTop: { flexDirection: "row", gap: 12 },
  entryText: { gap: 4 },
  thumb: { width: 72, height: 72, borderRadius: 10 },
  spread: { flexDirection: "row", alignItems: "center", gap: 8 },
  facts: { flexDirection: "row", borderTopWidth: 1, paddingTop: 10, gap: 12 },
  leave: { alignSelf: "flex-start" },
  identity: { alignItems: "center", gap: 10, paddingVertical: 18 },
  who: { alignItems: "center", gap: 2 },
  buttons: { flexDirection: "row", gap: 10, alignSelf: "stretch", marginTop: 4 },
  cameraDot: { position: "absolute", right: -2, bottom: -2, width: 26, height: 26, borderRadius: 13, borderWidth: 2, alignItems: "center", justifyContent: "center" },
  badges: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 6 },
  pill: { flexDirection: "row", alignItems: "center", gap: 5, borderWidth: 1, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3 },
  dot: { width: 7, height: 7, borderRadius: 4 },
  dashboard: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 64, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 10 },
  dashboardIcon: { width: 38, height: 38, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  round: { width: 32, height: 32, borderRadius: 16 },
  caps: { textTransform: "uppercase", letterSpacing: 0.8, marginTop: 4 },
  list: { padding: 0, gap: 0, overflow: "hidden" },
  line: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 50, paddingHorizontal: 14 },
  detail: { paddingHorizontal: 14, paddingVertical: 10, gap: 10 },
  detailRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  add: { flexDirection: "row", alignItems: "center", gap: 4, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 7 },
  phoneForm: { gap: 10 },
  dial: { width: 112 },
  figure: { flex: 1, gap: 4 },
  lease: { flexDirection: "row", alignItems: "center", gap: 8, borderTopWidth: 1, paddingTop: 10 },
});
