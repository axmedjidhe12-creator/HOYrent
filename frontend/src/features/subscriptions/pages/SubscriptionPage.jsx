import { Link, useNavigate } from "react-router-dom";
import {
  useGetMyBillingQuery,
  useGetMySubscriptionQuery,
  useGetSubscriptionPlansQuery,
} from "@/features/subscriptions/api/subscriptionsApiSlice";
import { usePermissions } from "@/hooks/usePermissions";
import { PlanCards } from "@/features/subscriptions/components/PlanCards";
import { SubscriptionStatusBadge } from "@/features/subscriptions/components/SubscriptionStatusBadge";
import { BillingStatusBadge } from "@/features/subscriptions/components/BillingStatusBadge";
import { formatPlanPrice } from "@/features/subscriptions/utils/currencies";
import { ErrorAlert } from "@/components/error-alert";
import { PageContainer } from "@/components/common/PageContainer";
import { ContentPanel } from "@/components/common/ContentPanel";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";

export default function SubscriptionPage() {
  const navigate = useNavigate();
  const { canAccess } = usePermissions();
  const canManage = canAccess(["Manage Own Subscription"]);

  const {
    data: me,
    isLoading: meLoading,
    isError: meError,
  } = useGetMySubscriptionQuery();
  const {
    data: plans = [],
    isLoading: plansLoading,
    isError: plansError,
  } = useGetSubscriptionPlansQuery();
  const { data: invoices = [], isLoading: billingLoading } =
    useGetMyBillingQuery(undefined, { skip: !canManage });

  const expired = me?.expired;
  // With no live plan, show the plan that ran out so the landlord can renew it.
  const subscription = me?.subscription || expired;
  const pending = me?.pending;
  const usage = me?.usage;
  const billing = me?.billing;
  const currentPlan = me?.plan || subscription?.SubscriptionPlan;
  // An expired plan still says "active" in its own row, so only the live one the server returns counts.
  const hasActivePlan = ["active", "trialing"].includes(me?.subscription?.status);
  const usagePct =
    hasActivePlan && usage?.limit != null && usage.limit > 0
      ? Math.min(100, Math.round((usage.current / usage.limit) * 100))
      : null;

  if (meError || plansError) {
    return (
      <ErrorAlert
        title="Failed to load subscription"
        description="We could not fetch your plan details."
      />
    );
  }

  if (meLoading || plansLoading) {
    return (
      <PageContainer variant="full">
        <div className="flex justify-center py-12">
          <Spinner />
        </div>
      </PageContainer>
    );
  }

  return (
    <PageContainer variant="full">
      <div>
        <h1 className="text-h1">Subscription</h1>
        <p className="text-muted-foreground">
          Choose a plan to open checkout. Your subscription is created only when
          you submit payment.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <ContentPanel title="Current plan" className="lg:col-span-2">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <p className="text-xs text-muted-foreground">Plan</p>
              <p className="text-lg font-semibold">
                {currentPlan?.name || "No active plan"}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Status</p>
              <div className="mt-1">
                <SubscriptionStatusBadge
                  status={subscription?.status}
                  expiresAt={subscription?.expires_at}
                />
              </div>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Billing</p>
              <p className="font-medium">{billing?.display || "—"}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Renews / expires</p>
              <p className="font-medium">
                {subscription?.expires_at
                  ? new Date(subscription.expires_at).toLocaleDateString()
                  : "—"}
              </p>
            </div>
          </div>
          {expired && !me?.subscription ? (
            <p className="mt-4 text-sm text-destructive">
              Your subscription expired on{" "}
              {new Date(expired.expires_at).toLocaleDateString()}. Choose a plan
              below to renew it before adding properties.
            </p>
          ) : null}
          {pending?.status === "pending" ? (
            <p className="mt-4 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
              <span>
                Pending plan:{" "}
                <span className="font-medium text-foreground">
                  {pending.SubscriptionPlan?.name || "Plan"}
                </span>
              </span>
              <BillingStatusBadge status="awaiting_confirmation" />
            </p>
          ) : null}
        </ContentPanel>

        <ContentPanel title="Property usage">
          <p className="text-stat tabular-nums">
            {usage?.current ?? 0}
            <span className="text-base font-normal text-muted-foreground">
              {!hasActivePlan
                ? " / 0"
                : usage?.limit == null
                  ? " / ∞"
                  : ` / ${usage.limit}`}
            </span>
          </p>
          {usagePct != null ? (
            <div className="mt-4 h-2 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-primary transition-all"
                style={{ width: `${usagePct}%` }}
              />
            </div>
          ) : (
            <p className="mt-3 text-sm text-muted-foreground">
              {hasActivePlan
                ? "Unlimited on your current plan."
                : "Subscribe and get activated to list properties."}
            </p>
          )}
        </ContentPanel>
      </div>

      <ContentPanel
        title="Plans"
        description="Currency is set by administrators on each plan."
      >
        <PlanCards
          plans={plans.filter((p) => p.is_active !== false)}
          currentPlanCode={hasActivePlan ? currentPlan?.code : null}
          selectedPlanId={
            pending?.status === "pending"
              ? pending.SubscriptionPlan?.id ?? pending.plan_id
              : hasActivePlan
                ? currentPlan?.id
                : undefined
          }
          canManage={canManage}
          onSubscribe={(plan) =>
            navigate(`/subscription/checkout?plan=${plan.id}`)
          }
        />
      </ContentPanel>

      {canManage ? (
        <ContentPanel title="Billing history">
          {billingLoading ? (
            <div className="flex justify-center py-6">
              <Spinner />
            </div>
          ) : !invoices?.length ? (
            <p className="text-sm text-muted-foreground">
              No invoices yet. Subscribe to a plan to create your first invoice.
            </p>
          ) : (
            <div className="flex flex-col gap-3">
              {invoices.map((invoice) => (
                <div
                  key={invoice.id}
                  className="flex flex-wrap items-center justify-between gap-3 border-b py-3 last:border-b-0"
                >
                  <div>
                    <p className="font-medium">
                      {invoice.invoice_number} ·{" "}
                      {invoice.BillingPlan?.name || "Plan"}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {formatPlanPrice(invoice.amount_cents, invoice.currency)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <BillingStatusBadge status={invoice.status} />
                    {invoice.status === "failed" ? (
                      <Button
                        size="sm"
                        variant="outline"
                        nativeButton={false}
                        render={
                          <Link
                            to={`/subscription/checkout?plan=${invoice.plan_id}`}
                          />
                        }
                      >
                        Retry payment
                      </Button>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          )}
        </ContentPanel>
      ) : null}
    </PageContainer>
  );
}
