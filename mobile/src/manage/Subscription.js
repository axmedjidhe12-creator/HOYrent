// A landlord's plan: the one they have, the plans to choose from, and paying for one.
// The server only lets a landlord add a home while a plan is active and has room in it.
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { CreditCard } from "lucide-react-native";

import { rental_management } from "../../../frontend/src/app/slices/role/rental_management";
import { request } from "../api";
import { useAuth } from "../auth";
import { useFeedback } from "../feedback";
import { useLanguage } from "../i18n";
import { BackBar, goBack, Screen } from "../layout";
import { useTheme } from "../theme";
import { Badge, Button, Card, Empty, ErrorAlert, Field, Select, Spinner, StatusBadge, Txt } from "../ui";
import { useData } from "../useData";
import { can, money } from "./sections";

const P = rental_management.subscription;

const PAYMENT_METHODS = [
  { value: "bank_transfer", label: "Bank transfer" },
  { value: "mobile_money", label: "Mobile money" },
  { value: "card_manual", label: "Card (manual confirmation)" },
  { value: "cash", label: "Cash" },
  { value: "other", label: "Other" },
];

const day = (value) => (value ? String(value).slice(0, 10) : "—");
const price = (cents, currency) => (cents == null ? "Custom" : money(Number(cents) / 100, currency));
const limitWords = (min, max) =>
  max == null ? "Unlimited properties" : min != null && min > 1 ? `${min}–${max} properties` : `Up to ${max} properties`;

/**
 * Where a landlord stands with the plan they pay for, and what (if anything) stops them adding a home:
 * "none", "waiting" (paid, not confirmed yet), "expired" or "full". `stop` is null when they may add one.
 * Like the website, super administrators are not held to a plan.
 */
export function useMySubscription(user) {
  const needed = can(user, P.view) && !can(user, ["Manage Clients"]);
  const { data, error, loading, reload } = useData(needed ? "/api/subscriptions/me" : null);
  const live = ["active", "trialing"].includes(data?.subscription?.status);
  const limit = data?.usage?.limit;
  const full = live && limit != null && Number(data.usage.current) >= Number(limit);
  let stop = null;
  if (data) {
    if (!live) stop = data.pending?.status === "pending" ? "waiting" : data.expired ? "expired" : "none";
    else if (full) stop = "full";
  }
  return { needed, data, error, loading, reload, live, stop };
}

const NOTICES = {
  none: { title: "Choose a plan", text: "You need an active plan to add homes. Pick one and send your payment." },
  waiting: {
    title: "Waiting for payment confirmation",
    text: "An administrator is checking your payment. You can add homes once your plan is active.",
  },
  expired: { title: "Your plan has ended", text: "Renew your plan to add homes." },
  full: { title: "Your plan is full", text: "Your plan has no free place for another home. Choose a bigger plan." },
};

/** What to do next, for a landlord whose plan does not let them add a home. */
export function PlanNotice({ stop, onPress }) {
  const { c } = useTheme();
  const { t } = useLanguage();
  const words = NOTICES[stop];
  if (!words) return null;
  return (
    <Card style={[styles.notice, { borderColor: c.warning }]}>
      <View style={styles.row}>
        <CreditCard size={22} color={c.warning} />
        <Txt variant="h3" style={styles.grow}>
          {t(words.title)}
        </Txt>
      </View>
      <Txt variant="sm" color={c.muted}>
        {t(words.text)}
      </Txt>
      {onPress ? <Button title={t("See plans")} onPress={onPress} /> : null}
    </Card>
  );
}

function Fact({ label, value }) {
  const { c } = useTheme();
  return (
    <View style={styles.fact}>
      <Txt variant="xs" color={c.muted}>
        {label}
      </Txt>
      <Txt variant="sm" weight={600} style={styles.value} numberOfLines={1}>
        {value}
      </Txt>
    </View>
  );
}

function Bar({ percent }) {
  const { c } = useTheme();
  return (
    <View style={[styles.track, { backgroundColor: c.mutedSurface }]}>
      <View style={[styles.fill, { width: `${percent}%`, backgroundColor: c.primary }]} />
    </View>
  );
}

export default function SubscriptionScreen({ navigation }) {
  const { c } = useTheme();
  const { t } = useLanguage();
  const { user } = useAuth();
  const canManage = can(user, P.manage);
  const mine = useData("/api/subscriptions/me");
  const plans = useData("/api/subscriptions/plans");
  const bills = useData(canManage ? "/api/subscriptions/billing/me" : null);

  const me = mine.data;
  const live = Boolean(me?.subscription);
  const expired = me?.expired;
  const subscription = me?.subscription || expired;
  const pending = me?.pending?.status === "pending" ? me.pending : null;
  const plan = me?.plan || subscription?.SubscriptionPlan;
  const usage = me?.usage;
  const percent = live && usage?.limit > 0 ? Math.min(100, Math.round((usage.current / usage.limit) * 100)) : null;
  // The card marked first: the plan they have, or the one they are waiting for.
  const marked = pending ? (pending.SubscriptionPlan?.id ?? pending.plan_id) : live ? plan?.id : undefined;
  const open = (plans.data ?? []).filter((item) => item.is_active !== false);
  const ordered = [...open.filter((item) => item.price_cents != null), ...open.filter((item) => item.price_cents == null)];
  const error = mine.error || plans.error;
  const first = (mine.loading && !me) || (plans.loading && !plans.data);
  const reload = () => {
    mine.reload();
    plans.reload();
    bills.reload();
  };

  return (
    <Screen
      header={<BackBar title={t("Subscription")} />}
      inset
      refreshing={(mine.loading || plans.loading) && Boolean(me)}
      onRefresh={reload}
    >
      <View style={styles.page}>
        <Txt variant="sm" color={c.muted}>
          {t("Choose a plan, then send your payment. An administrator confirms it and opens your plan.")}
        </Txt>
        {error ? <ErrorAlert description={t(error)} action={t("Try again")} onPress={reload} /> : null}
        {first && !error ? <Spinner /> : null}

        {me ? (
          <>
            <Card style={styles.group}>
              <View style={styles.row}>
                <Txt variant="h3" style={styles.grow} numberOfLines={1}>
                  {plan?.name ? plan.name : t("No active plan")}
                </Txt>
                {live ? (
                  <StatusBadge value={me.subscription.status} />
                ) : expired ? (
                  <StatusBadge value="expired" />
                ) : (
                  <Badge label={t("None")} />
                )}
              </View>
              <Fact label={t("Billing")} value={me.billing?.display || "—"} />
              <Fact label={t("Renews / expires")} value={day(subscription?.expires_at)} />
              {expired && !live ? (
                <Txt variant="sm" color={c.danger}>
                  {t(`Your subscription expired on ${day(expired.expires_at)}. Choose a plan below to renew it before adding homes.`)}
                </Txt>
              ) : null}
              {pending ? (
                <View style={styles.row}>
                  <Txt variant="sm" color={c.muted} style={styles.grow}>
                    {t("Pending plan:")} <Txt variant="sm" weight={600}>{pending.SubscriptionPlan?.name ?? t("Plan")}</Txt>
                  </Txt>
                  <StatusBadge value="awaiting_confirmation" />
                </View>
              ) : null}
            </Card>

            <Card style={styles.group}>
              <Txt variant="h3">{t("Property usage")}</Txt>
              <Txt variant="stat">
                {usage?.current ?? 0}
                <Txt variant="base" color={c.muted}>
                  {!live ? " / 0" : usage?.limit == null ? " / ∞" : ` / ${usage.limit}`}
                </Txt>
              </Txt>
              {percent != null ? <Bar percent={percent} /> : null}
              {percent == null ? (
                <Txt variant="sm" color={c.muted}>
                  {t(live ? "Unlimited on your current plan." : "Subscribe and get activated to list properties.")}
                </Txt>
              ) : null}
            </Card>
          </>
        ) : null}

        {plans.data ? (
          <View style={styles.list}>
            <Txt variant="h3">{t("Plans")}</Txt>
            {!ordered.length ? <Empty>{t("There are no plans to choose from yet.")}</Empty> : null}
            {ordered.map((item) => {
              const custom = item.price_cents == null;
              const current = live && plan?.code === item.code;
              const picked = marked === item.id;
              return (
                // The thicker line takes a pixel from the padding, so the words do not move.
                <Card key={item.id} style={[styles.plan, picked && { borderColor: c.primary, borderWidth: 2, padding: 13 }]}>
                  <View style={styles.row}>
                    <Txt variant="h3" style={styles.grow} numberOfLines={1}>
                      {item.name}
                    </Txt>
                    {current ? <Badge label={t("Current")} /> : null}
                    {!current && picked ? <Badge label={t("Selected")} /> : null}
                  </View>
                  {item.description ? (
                    <Txt variant="sm" color={c.muted}>
                      {item.description}
                    </Txt>
                  ) : null}
                  <Txt variant="stat">
                    {custom ? t("Custom") : price(item.price_cents, item.currency)}
                    {!custom ? (
                      <Txt variant="sm" color={c.muted}>
                        {" "}
                        {t("/ month")}
                      </Txt>
                    ) : null}
                  </Txt>
                  <Txt variant="sm" color={c.muted}>
                    {t(limitWords(item.min_properties, item.max_properties))}
                  </Txt>
                  {canManage ? (
                    custom ? (
                      <Button title={t("Contact admin")} variant="outline" disabled />
                    ) : (
                      <Button
                        title={t(current ? "Current plan" : "Subscribe")}
                        variant={current ? "outline" : "primary"}
                        disabled={current}
                        onPress={() => navigation.navigate("Checkout", { plan: item.id })}
                      />
                    )
                  ) : null}
                </Card>
              );
            })}
          </View>
        ) : null}

        {canManage && me ? (
          <View style={styles.list}>
            <Txt variant="h3">{t("Billing history")}</Txt>
            {bills.error ? <ErrorAlert description={t(bills.error)} action={t("Try again")} onPress={bills.reload} /> : null}
            {bills.data && !bills.data.length ? (
              <Empty>{t("No invoices yet. Subscribe to a plan to create your first invoice.")}</Empty>
            ) : null}
            {(bills.data ?? []).map((invoice) => (
              <Card key={invoice.id} style={styles.group}>
                <View style={styles.row}>
                  <View style={styles.grow}>
                    <Txt variant="sm" weight={600} numberOfLines={1}>
                      {invoice.invoice_number}
                    </Txt>
                    <Txt variant="xs" color={c.muted} numberOfLines={1}>
                      {invoice.BillingPlan?.name ?? t("Plan")} · {price(invoice.amount_cents, invoice.currency)}
                    </Txt>
                  </View>
                  <StatusBadge value={invoice.status} />
                </View>
                {invoice.status === "failed" ? (
                  <Button
                    title={t("Retry payment")}
                    variant="outline"
                    size="sm"
                    onPress={() => navigation.navigate("Checkout", { plan: invoice.plan_id })}
                  />
                ) : null}
              </Card>
            ))}
          </View>
        ) : null}
      </View>
    </Screen>
  );
}

/** Review the plan, then send the payment details: the plan is only asked for here, not before. */
export function CheckoutScreen({ navigation, route }) {
  const { c } = useTheme();
  const { t } = useLanguage();
  const { toast } = useFeedback();
  const planId = Number(route.params?.plan);
  const plans = useData("/api/subscriptions/plans");
  const [method, setMethod] = useState("bank_transfer");
  const [reference, setReference] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);

  const plan = (plans.data ?? []).find((item) => Number(item.id) === planId);
  const custom = plan && plan.price_cents == null;
  const ready = plan && !custom;

  const send = async () => {
    setBusy(true);
    try {
      const result = await request("/api/subscriptions/billing/subscribe", {
        method: "POST",
        body: { plan_id: plan.id, payment_method: method, payment_reference: reference.trim(), notes: notes.trim() },
      });
      toast(t("Payment submitted"), { type: "success", description: t(result?.message ?? "") });
      goBack(navigation);
    } catch (e) {
      toast(t("Could not submit payment"), { type: "error", description: t(e.message) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen
      header={<BackBar title={t("Checkout")} />}
      inset
      bottom={ready ? <Button title={t("Submit payment")} busy={busy} onPress={send} /> : undefined}
    >
      <View style={styles.page}>
        {plans.error ? <ErrorAlert title={t("Checkout unavailable")} description={t(plans.error)} action={t("Try again")} onPress={plans.reload} /> : null}
        {plans.loading && !plans.data ? <Spinner /> : null}
        {plans.data && !plan ? (
          <>
            <ErrorAlert title={t("No plan selected")} description={t("Choose a plan from the subscription page first.")} />
            <Button title={t("Back to plans")} variant="outline" onPress={() => goBack(navigation)} />
          </>
        ) : null}
        {custom ? (
          <>
            <ErrorAlert title={t("Custom plan")} description={t("This plan requires an administrator to assign pricing.")} />
            <Button title={t("Back to plans")} variant="outline" onPress={() => goBack(navigation)} />
          </>
        ) : null}

        {ready ? (
          <>
            <Card style={styles.group}>
              <Txt variant="h3">{t("Order summary")}</Txt>
              <View style={styles.row}>
                <View style={styles.grow}>
                  <Txt variant="sm" weight={600}>
                    {plan.name}
                  </Txt>
                  <Txt variant="xs" color={c.muted}>
                    {plan.description || t("Monthly subscription")}
                  </Txt>
                </View>
                <Txt variant="price">{price(plan.price_cents, plan.currency)}</Txt>
              </View>
              <Txt variant="xs" color={c.muted}>
                {t(`Billed in ${plan.currency}. Choosing a plan only opened this page: your plan is sent when you submit payment.`)}
              </Txt>
            </Card>

            <Card style={styles.group}>
              <View>
                <Txt variant="h3">{t("Payment details")}</Txt>
                <Txt variant="xs" color={c.muted}>
                  {t("Submit payment to create your subscription request.")}
                </Txt>
              </View>
              <View style={styles.method}>
                <Txt variant="sm" weight={600}>
                  {t("Payment method")}
                </Txt>
                <Select
                  label={t("Payment method")}
                  value={method}
                  onChange={setMethod}
                  options={PAYMENT_METHODS.map((option) => ({ ...option, label: t(option.label) }))}
                />
              </View>
              <Field
                label={t("Payment reference")}
                placeholder={t("Transaction ID / receipt number")}
                value={reference}
                onChangeText={setReference}
              />
              <Field
                label={t("Notes (optional)")}
                placeholder={t("Anything your admin should know")}
                multiline
                value={notes}
                onChangeText={setNotes}
              />
              <Txt variant="xs" color={c.muted}>
                {t("Submitting payment creates your invoice and pending subscription. An admin confirms payment to activate listing access.")}
              </Txt>
            </Card>
          </>
        ) : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  page: { padding: 16, gap: 14 },
  group: { gap: 10 },
  list: { gap: 10 },
  plan: { gap: 8 },
  notice: { gap: 10, borderWidth: 1 },
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  grow: { flex: 1, minWidth: 0 },
  fact: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
  value: { flexShrink: 1, textAlign: "right" },
  track: { height: 8, borderRadius: 4, overflow: "hidden" },
  fill: { height: 8, borderRadius: 4 },
  method: { gap: 6 },
});
