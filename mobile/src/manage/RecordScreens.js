// One list from the dashboard, and one row of it with what can be done to it.
import { useState } from "react";
import { Image, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { Plus, Search } from "lucide-react-native";

import { request } from "../api";
import { useAuth } from "../auth";
import { photo } from "../config";
import { useFeedback } from "../feedback";
import { useLanguage } from "../i18n";
import { BackBar, Screen } from "../layout";
import { PhotoViewer } from "../photos";
import { useTheme } from "../theme";
import { Button, Card, Empty, ErrorAlert, Field, SearchBox, Select, Spinner, StatusBadge, Txt } from "../ui";
import { useData } from "../useData";
import { rowsOf, sectionOf } from "./sections";
import { PlanNotice, useMySubscription } from "./Subscription";
import { useLandlordProfile, VerifyNotice } from "./Verify";

/** Sends an action to the server, after asking when it should, and says what happened. */
function useAct(done) {
  const { t } = useLanguage();
  const { confirm, toast } = useFeedback();
  const [busy, setBusy] = useState("");
  const act = async (action, extra) => {
    if (action.confirm) {
      const agreed = await confirm({ title: t(`${action.title}?`), message: t(action.confirm), confirmText: t(action.title) });
      if (!agreed) return false;
    }
    setBusy(action.title);
    try {
      const result = await request(action.path, { method: action.method, body: { ...action.body, ...extra } });
      toast(t(result?.message || "Successfully Updated"), { type: "success" });
      done();
      return true;
    } catch (e) {
      toast(t("That did not work"), { type: "error", description: t(e.message) });
      return false;
    } finally {
      setBusy("");
    }
  };
  return { act, busy };
}

const EMPTY_LEAVE = { leave_type_id: "", start_date: "", end_date: "", reason: "" };

/** Asking for leave. Dates are typed as year-month-day. */
function LeaveForm({ data, onSent }) {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_LEAVE);
  const { act, busy } = useAct(() => {
    setForm(EMPTY_LEAVE);
    setOpen(false);
    onSent();
  });
  const set = (name) => (value) => setForm((current) => ({ ...current, [name]: value }));

  if (!open) return <Button title={t("Request leave")} onPress={() => setOpen(true)} />;
  return (
    <Card>
      <Select
        label={t("Leave type")}
        value={form.leave_type_id}
        shown={form.leave_type_id ? undefined : t("Leave type")}
        onChange={set("leave_type_id")}
        options={(data?.types ?? []).map((type) => ({ key: type.id, value: type.id, label: t(type.name) }))}
      />
      <Field label={t("From")} placeholder="2027-01-15" value={form.start_date} onChangeText={set("start_date")} />
      <Field label={t("To")} placeholder="2027-01-16" value={form.end_date} onChangeText={set("end_date")} />
      <Field label={t("Reason")} value={form.reason} onChangeText={set("reason")} />
      <Button
        title={t("Send request")}
        busy={Boolean(busy)}
        onPress={() => act({ title: "Send request", method: "POST", path: "/api/hr/me/leave" }, form)}
      />
      <Button title={t("Cancel")} variant="outline" onPress={() => setOpen(false)} />
    </Card>
  );
}

export function RecordsScreen({ route, navigation }) {
  const section = sectionOf(route.params.section);
  const { c } = useTheme();
  const { t } = useLanguage();
  const { user } = useAuth();
  const { data, error, loading, reload } = useData(user ? section.path : null);
  const { act, busy } = useAct(reload);
  const [text, setText] = useState("");
  const words = text.trim().toLowerCase();
  const rows = rowsOf(section, data)
    .map((row) => ({ id: row.id, ...section.item(row, user) }))
    .filter((row) => `${row.title} ${row.subtitle ?? ""} ${row.status ?? ""}`.toLowerCase().includes(words));
  // A landlord reaches Properties only once the people who verify landlords have said yes.
  const mine = useLandlordProfile(section.key === "properties" ? user : null);
  const blocked = section.key === "properties" && user?.role === "Landlord" && mine.status !== "verified";
  const plan = useMySubscription(section.key === "properties" ? user : null);

  if (blocked) {
    return (
      <Screen header={<BackBar title={t(section.title)} />} inset refreshing={mine.loading && Boolean(mine.status)} onRefresh={mine.reload}>
        <View style={styles.page}>
          {mine.error ? <ErrorAlert description={t(mine.error)} action={t("Try again")} onPress={mine.reload} /> : null}
          {!mine.status && !mine.error ? <Spinner /> : null}
          <VerifyNotice
            status={mine.status}
            reason={mine.profile?.rejection_reason}
            onPress={() => navigation.navigate("Verify")}
          />
        </View>
      </Screen>
    );
  }

  return (
    <Screen header={<BackBar title={t(section.title)} />} inset refreshing={loading && Boolean(data)} onRefresh={reload}>
      <View style={styles.page}>
        {section.tools ? (
          <View style={styles.pair}>
            {section.tools.map((tool) => (
              <Button
                key={tool.title}
                title={t(tool.title)}
                variant={tool.variant}
                busy={busy === tool.title}
                onPress={() => act(tool)}
                style={styles.grow}
              />
            ))}
          </View>
        ) : null}
        {section.form === "leave" ? <LeaveForm data={data} onSent={reload} /> : null}
        {section.create?.allowed(user) && mine.status === "verified" ? (
          // Without a plan that has room, the way to one is shown instead of the button.
          plan.stop ? (
            <PlanNotice stop={plan.stop} onPress={() => navigation.navigate("Subscription")} />
          ) : (
            <Button
              title={t(section.create.title)}
              icon={Plus}
              variant={rows.length ? "outline" : "primary"}
              onPress={() => navigation.navigate(section.create.screen)}
            />
          )
        ) : null}
        <SearchBox icon={Search} placeholder={t("Search...")} value={text} onChangeText={setText} />
        {error ? <ErrorAlert description={t(error)} action={t("Try again")} onPress={reload} /> : null}
        {loading && !data ? <Spinner /> : null}
        {rows.map((row) => (
          <Card
            key={row.id}
            label={row.title}
            onPress={() => navigation.navigate("Record", { section: section.key, id: row.id })}
          >
            {section.cover && row.images?.[0] ? (
              <Image
                source={photo(row.images[0])}
                resizeMode="cover"
                accessibilityIgnoresInvertColors
                style={[styles.cover, { backgroundColor: c.mutedSurface }]}
              />
            ) : null}
            <View style={styles.titleRow}>
              <View style={styles.grow}>
                <Txt variant="sm" weight={600}>
                  {t(row.title)}
                </Txt>
                {row.subtitle ? (
                  <Txt variant="xs" color={c.muted}>
                    {row.subtitle}
                  </Txt>
                ) : null}
              </View>
              {row.status ? <StatusBadge value={row.status} /> : null}
            </View>
            {row.value ? (
              <Txt variant="xs" weight={600}>
                {t(row.value)}
              </Txt>
            ) : null}
          </Card>
        ))}
        {data && !rows.length ? <Empty>{t("Nothing here yet.")}</Empty> : null}
      </View>
    </Screen>
  );
}

export function RecordScreen({ route }) {
  const section = sectionOf(route.params.section);
  const { c } = useTheme();
  const { t } = useLanguage();
  const { user } = useAuth();
  const { data, error, loading, reload } = useData(user ? section.path : null);
  const { act, busy } = useAct(reload);
  // The action waiting for a reason to be typed.
  const [asking, setAsking] = useState(null);
  const [reason, setReason] = useState("");
  const [open, setOpen] = useState(null);
  const found = rowsOf(section, data).find((row) => String(row.id) === String(route.params.id));
  const item = found ? section.item(found, user) : null;

  const press = (action) => {
    if (!action.reason) return act(action);
    setReason("");
    setAsking(action);
  };

  return (
    <Screen header={<BackBar title={t(section.title)} />} inset refreshing={loading && Boolean(data)} onRefresh={reload}>
      <View style={styles.page}>
        {error ? <ErrorAlert description={t(error)} action={t("Try again")} onPress={reload} /> : null}
        {loading && !data ? <Spinner /> : null}
        {data && !item ? <Empty>{t("Nothing here yet.")}</Empty> : null}
        {item ? (
          <>
            <View style={styles.titleRow}>
              <Txt variant="h2" style={styles.grow}>
                {t(item.title)}
              </Txt>
              {item.status ? <StatusBadge value={item.status} /> : null}
            </View>

            {item.images?.length ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pictures}>
                {item.images.map((uri, at) => (
                  <Pressable key={uri} accessibilityRole="imagebutton" accessibilityLabel={t("View photo")} onPress={() => setOpen(at)}>
                    <Image source={photo(uri)} style={[styles.picture, { backgroundColor: c.mutedSurface }]} />
                  </Pressable>
                ))}
              </ScrollView>
            ) : null}
            {open !== null ? <PhotoViewer images={item.images} start={open} onClose={() => setOpen(null)} /> : null}

            <Card style={styles.facts}>
              {item.facts
                .filter(([, value]) => value !== null && value !== undefined && value !== "" && value !== "—")
                .map(([label, value], at) => (
                  <View key={label} style={[styles.fact, at > 0 && { borderTopWidth: 1, borderTopColor: c.border }]}>
                    <Txt variant="xs" color={c.muted} style={styles.factLabel}>
                      {t(label)}
                    </Txt>
                    <Txt variant="sm" weight={500} style={styles.grow}>
                      {t(String(value))}
                    </Txt>
                  </View>
                ))}
            </Card>

            {asking ? (
              <Card>
                <Field label={t("Reason")} value={reason} onChangeText={setReason} />
                <Button
                  title={t(asking.title)}
                  variant="destructive"
                  busy={busy === asking.title}
                  disabled={!reason.trim()}
                  onPress={async () => {
                    if (await act(asking, { [asking.reason]: reason.trim() })) setAsking(null);
                  }}
                />
                <Button title={t("Cancel")} variant="outline" onPress={() => setAsking(null)} />
              </Card>
            ) : (
              item.actions?.map((action) => (
                <Button
                  key={action.title}
                  title={t(action.title)}
                  variant={action.variant}
                  busy={busy === action.title}
                  disabled={Boolean(busy)}
                  onPress={() => press(action)}
                />
              ))
            )}
          </>
        ) : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  page: { padding: 16, gap: 10 },
  grow: { flex: 1, minWidth: 0 },
  pair: { flexDirection: "row", gap: 8 },
  titleRow: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  cover: { width: "100%", height: 150, borderRadius: 10 },
  pictures: { gap: 8 },
  picture: { width: 132, height: 99, borderRadius: 10 },
  facts: { paddingVertical: 4, gap: 0 },
  fact: { flexDirection: "row", gap: 10, paddingVertical: 9 },
  factLabel: { width: 112 },
});
