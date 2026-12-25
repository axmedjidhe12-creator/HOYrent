// The dashboard of landlords, staff and administrators: their figures, then their lists.
import { Pressable, StyleSheet, View } from "react-native";
import { CreditCard, Plus, ShieldCheck } from "lucide-react-native";

import { useAuth } from "../auth";
import { useLanguage } from "../i18n";
import { BackBar, goBack, Screen, TopBar } from "../layout";
import { useTheme } from "../theme";
import { Button, Card, Empty, ErrorAlert, Spinner, Txt } from "../ui";
import { useData } from "../useData";
import { can, GROUPS, isStaff, money, SECTIONS, sectionOf } from "./sections";
import { PlanNotice, useMySubscription } from "./Subscription";
import { useLandlordProfile, VerifyNotice } from "./Verify";

const total = (map) => {
  const entry = Object.entries(map ?? {}).find(([, value]) => Number(value) > 0);
  return entry ? money(entry[1], entry[0]) : "0";
};

/** [label, value, list it opens] for each block of figures this person may see. */
function useFigures(user) {
  const admin = can(user, ["View Admin Dashboard"]);
  const landlord = user?.role === "Landlord";
  const hr = can(user, ["View HR Dashboard"]);
  const rental = useData(admin || landlord ? "/api/dashboard/overview" : null);
  const counts = useData(admin ? "/api/admin/dashboard" : null);
  const people = useData(hr ? "/api/hr/dashboard" : null);

  const finance = rental.data?.finance;
  const figures = [];
  if (admin && counts.data) {
    const { landlords = {}, properties = {}, queue = {}, users = {} } = counts.data;
    figures.push(
      ["Pending landlords", landlords.pending, "landlords"],
      ["Verified landlords", landlords.verified, "landlords"],
      ["Active homes", properties.active, "properties"],
      ["Rented homes", properties.rented, "properties"],
      ["Homes to verify", properties.pending, "properties"],
      ["In queue", queue.active, "requests"],
      ["Users", users.total, "users"],
      ["Occupancy", `${finance?.rentals?.occupancy_rate ?? 0}%`],
    );
  }
  if (!admin && landlord && finance) {
    figures.push(
      ["My homes", finance.properties?.total, "properties"],
      ["Rented homes", finance.properties?.rented, "properties"],
      ["In queue", finance.rentals?.queue_active, "requests"],
      ["Occupancy", `${finance.rentals?.occupancy_rate ?? 0}%`],
      ["Monthly rent", total(finance.rentals?.rented_monthly_by_currency)],
      ["Plan", finance.subscription?.plan_name ?? "—", "subscription"],
    );
  }
  if (hr && people.data) {
    figures.push(
      ["Employees", people.data.employees?.total, "employees"],
      ["On leave", people.data.employees?.on_leave, "leave"],
      ["Pending leave", people.data.pendingLeave, "leave"],
      ["Late arrivals", people.data.lateArrivals, "attendance"],
    );
  }

  const all = [rental, counts, people];
  return {
    figures,
    error: all.find((one) => one.error)?.error,
    loading: all.some((one) => one.loading),
    reload: () => all.forEach((one) => one.reload()),
  };
}

/** `back` is set when the page was opened over another, not from the bar at the bottom. */
export default function ManageScreen({ navigation, back = false }) {
  const { c } = useTheme();
  const { t } = useLanguage();
  const { user } = useAuth();
  const { figures, error, loading, reload } = useFigures(user);
  const mine = useLandlordProfile(user);
  const plan = useMySubscription(user);
  const open = SECTIONS.filter((section) => section.show(user));
  // Whoever the website offers "Subscription" to sees it here too.
  const pays = can(user, ["View Subscription", "Manage Own Subscription", "Manage Subscriptions"]);
  // A verified landlord sees "Add a home" at once, not only inside Properties.
  const create = sectionOf("properties").create;
  const adds = user?.role === "Landlord" && mine.status === "verified" && create.allowed(user) && !plan.stop;
  const unverified = Boolean(mine.status) && mine.status !== "verified";
  const header = back ? <BackBar title={t("Dashboard")} onBack={() => goBack(navigation)} /> : <TopBar />;
  const refresh = () => {
    reload();
    mine.reload();
    plan.reload();
  };

  return (
    <Screen header={header} inset={back} refreshing={loading && figures.length > 0} onRefresh={refresh}>
      <View style={styles.page}>
        {!isStaff(user) ? (
          <Empty>{t("Log in to see your queue and requests.")}</Empty>
        ) : (
          <>
            <View>
              <Txt variant="h2">
                {t("Welcome back,")} {user.first_name}
              </Txt>
              <Txt variant="xs" color={c.muted}>
                {t(user.role)}
              </Txt>
            </View>
            {adds ? <Button title={t(create.title)} icon={Plus} onPress={() => navigation.navigate(create.screen)} /> : null}
            {/* Until the landlord is verified, the same place leads to the Verify page instead. */}
            {unverified ? (
              <>
                <Button title={t("Verify landlord")} icon={ShieldCheck} onPress={() => navigation.navigate("Verify")} />
                <VerifyNotice status={mine.status} reason={mine.profile?.rejection_reason} />
              </>
            ) : null}
            {user.role === "Landlord" && mine.status === "verified" && plan.stop ? (
              <PlanNotice stop={plan.stop} onPress={() => navigation.navigate("Subscription")} />
            ) : null}
            {error ? <ErrorAlert description={t(error)} action={t("Try again")} onPress={reload} /> : null}
            {loading && !figures.length ? <Spinner /> : null}
            <View style={styles.grid}>
              {figures.map(([label, value, section]) => (
                <Card
                  key={label}
                  style={styles.figure}
                  label={t(label)}
                  onPress={
                    section === "subscription" && pays
                      ? () => navigation.navigate("Subscription")
                      : open.some((one) => one.key === section)
                        ? () => navigation.navigate("Records", { section })
                        : undefined
                  }
                >
                  <Txt variant="xs" color={c.muted} numberOfLines={1}>
                    {t(label)}
                  </Txt>
                  <Txt variant="stat" numberOfLines={1} adjustsFontSizeToFit>
                    {value ?? 0}
                  </Txt>
                </Card>
              ))}
            </View>
            {GROUPS.map((group) => {
              const sections = open.filter((section) => section.group === group);
              if (!sections.length) return null;
              return (
                <View key={group} style={styles.group}>
                  <Txt variant="h3">{t(group)}</Txt>
                  <View style={styles.grid}>
                    {sections.map(({ key, title, icon: Icon }) => (
                      <Pressable
                        key={key}
                        accessibilityRole="button"
                        accessibilityLabel={t(title)}
                        onPress={() => navigation.navigate("Records", { section: key })}
                        style={({ pressed }) => [
                          styles.tile,
                          { backgroundColor: c.card, borderColor: c.border },
                          pressed && { backgroundColor: c.mutedSurface },
                        ]}
                      >
                        <View style={[styles.icon, { backgroundColor: c.accentSubtle }]}>
                          <Icon size={18} color={c.accentText} />
                        </View>
                        <Txt variant="xs" weight={600} numberOfLines={2} style={styles.grow}>
                          {t(title)}
                        </Txt>
                      </Pressable>
                    ))}
                  </View>
                </View>
              );
            })}
            {pays ? (
              <View style={styles.group}>
                <Txt variant="h3">{t("Account")}</Txt>
                <View style={styles.grid}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={t("Subscription")}
                    onPress={() => navigation.navigate("Subscription")}
                    style={({ pressed }) => [
                      styles.tile,
                      { backgroundColor: c.card, borderColor: c.border },
                      pressed && { backgroundColor: c.mutedSurface },
                    ]}
                  >
                    <View style={[styles.icon, { backgroundColor: c.accentSubtle }]}>
                      <CreditCard size={18} color={c.accentText} />
                    </View>
                    <Txt variant="xs" weight={600} numberOfLines={2} style={styles.grow}>
                      {t("Subscription")}
                    </Txt>
                  </Pressable>
                </View>
              </View>
            ) : null}
            {!open.length && !pays ? <Empty>{t("There is nothing for this account yet.")}</Empty> : null}
          </>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  page: { padding: 16, gap: 14 },
  group: { gap: 8 },
  grid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: 8 },
  figure: { width: "48.8%", gap: 2 },
  tile: { width: "48.8%", flexDirection: "row", alignItems: "center", gap: 10, borderWidth: 1, borderRadius: 14, padding: 10 },
  icon: { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  grow: { flex: 1 },
});
