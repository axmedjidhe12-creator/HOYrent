import { Badge } from "@/components/ui/badge";
import { ContentPanel } from "@/components/common/ContentPanel";
import {
  formatMoney,
  nonZeroCurrencyEntries,
  primaryCurrency,
} from "@/features/dashboard/utils/formatMoney";

function CurrencyList({ map, cents = false, empty = "No amounts yet" }) {
  const entries = nonZeroCurrencyEntries(map, { cents });
  if (!entries.length) {
    return <p className="text-sm text-muted-foreground">{empty}</p>;
  }
  return (
    <ul className="flex flex-col gap-2">
      {entries.map((row) => (
        <li
          key={row.currency}
          className="flex items-center justify-between gap-3 text-sm"
        >
          <span className="text-muted-foreground">{row.currency}</span>
          <span className="font-medium tabular-nums">{row.label}</span>
        </li>
      ))}
    </ul>
  );
}

function StatRow({ label, value }) {
  return (
    <div className="flex items-center justify-between gap-3 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium tabular-nums">{value}</span>
    </div>
  );
}

function AdminFinancePanels({ finance }) {
  const subs = finance?.subscriptions || {};
  const billing = finance?.billing || {};
  const rentals = finance?.rentals || {};
  const plans = subs.by_plan || [];

  return (
    <div className="grid gap-4 px-4 lg:grid-cols-3 lg:px-6">
      <ContentPanel
        title="Subscriptions"
        description="Active plans and recurring revenue (MRR)"
      >
        <div className="flex flex-col gap-3">
          <StatRow label="Active" value={subs.active ?? 0} />
          <StatRow label="Trialing" value={subs.trialing ?? 0} />
          <StatRow label="Pending activation" value={subs.pending ?? 0} />
          <StatRow label="Cancelled" value={subs.cancelled ?? 0} />
          <div className="border-t pt-3">
            <p className="mb-2 text-xs font-medium text-muted-foreground">
              Monthly recurring (MRR)
            </p>
            <CurrencyList map={subs.mrr_cents_by_currency} cents empty="No MRR yet" />
          </div>
          {plans.length ? (
            <div className="border-t pt-3">
              <p className="mb-2 text-xs font-medium text-muted-foreground">
                By plan
              </p>
              <ul className="flex flex-col gap-2">
                {plans.map((plan) => (
                  <li
                    key={`${plan.plan_id}-${plan.currency}`}
                    className="flex items-start justify-between gap-2 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium">{plan.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {plan.count} subscriber{plan.count === 1 ? "" : "s"}
                      </p>
                    </div>
                    <Badge variant="outline" className="shrink-0 tabular-nums">
                      {formatMoney(plan.mrr_cents, plan.currency, { cents: true })}
                    </Badge>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      </ContentPanel>

      <ContentPanel
        title="Billing"
        description="Confirmed payments and invoices awaiting review"
      >
        <div className="flex flex-col gap-3">
          <StatRow label="Paid invoices" value={billing.paid_count ?? 0} />
          <StatRow
            label="Awaiting confirmation"
            value={billing.awaiting_count ?? 0}
          />
          <StatRow label="Failed" value={billing.failed_count ?? 0} />
          <StatRow label="Refunded" value={billing.refunded_count ?? 0} />
          <div className="border-t pt-3">
            <p className="mb-2 text-xs font-medium text-muted-foreground">
              Lifetime paid revenue
            </p>
            <CurrencyList
              map={billing.paid_cents_by_currency}
              cents
              empty="No paid invoices yet"
            />
          </div>
          <div className="border-t pt-3">
            <p className="mb-2 text-xs font-medium text-muted-foreground">
              Pending confirmation
            </p>
            <CurrencyList
              map={billing.awaiting_cents_by_currency}
              cents
              empty="Nothing waiting"
            />
          </div>
        </div>
      </ContentPanel>

      <ContentPanel
        title="Rental portfolio"
        description="Listed and rented property values"
      >
        <div className="flex flex-col gap-3">
          <StatRow label="Active listings" value={rentals.active_listings ?? 0} />
          <StatRow label="Rented" value={rentals.rented ?? 0} />
          <StatRow
            label="Occupancy"
            value={`${rentals.occupancy_rate ?? 0}%`}
          />
          <StatRow
            label="Accepted leases"
            value={rentals.accepted_requests ?? 0}
          />
          <StatRow label="Active queue" value={rentals.queue_active ?? 0} />
          <div className="border-t pt-3">
            <p className="mb-2 text-xs font-medium text-muted-foreground">
              Monthly rent on rented units
            </p>
            <CurrencyList
              map={rentals.rented_monthly_by_currency}
              empty="No rented properties"
            />
          </div>
          <div className="border-t pt-3">
            <p className="mb-2 text-xs font-medium text-muted-foreground">
              Active listing ask rents
            </p>
            <CurrencyList
              map={rentals.active_listing_value_by_currency}
              empty="No active listings"
            />
          </div>
        </div>
      </ContentPanel>
    </div>
  );
}

function LandlordFinancePanels({ finance }) {
  const sub = finance?.subscription;
  const props = finance?.properties || {};
  const rentals = finance?.rentals || {};
  const billing = finance?.billing || {};

  return (
    <div className="grid gap-4 px-4 lg:grid-cols-3 lg:px-6">
      <ContentPanel title="Your subscription" description="Plan and billing status">
        {sub ? (
          <div className="flex flex-col gap-3">
            <StatRow label="Status" value={sub.status} />
            <StatRow label="Plan" value={sub.plan_name || "—"} />
            <StatRow
              label="Monthly"
              value={
                sub.monthly_cents == null
                  ? "Custom"
                  : formatMoney(sub.monthly_cents, sub.currency, { cents: true })
              }
            />
            <StatRow
              label="Property cap"
              value={sub.max_properties == null ? "Unlimited" : sub.max_properties}
            />
            <StatRow
              label="Expires"
              value={
                sub.expires_at
                  ? new Date(sub.expires_at).toLocaleDateString()
                  : "—"
              }
            />
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">
            No subscription yet. Choose a plan to publish more properties.
          </p>
        )}
        <div className="mt-4 border-t pt-3">
          <p className="mb-2 text-xs font-medium text-muted-foreground">
            Paid to platform
          </p>
          <CurrencyList
            map={billing.paid_cents_by_currency}
            cents
            empty="No payments yet"
          />
        </div>
        {billing.awaiting_count > 0 ? (
          <div className="mt-3 border-t pt-3">
            <p className="mb-2 text-xs font-medium text-muted-foreground">
              Awaiting confirmation ({billing.awaiting_count})
            </p>
            <CurrencyList map={billing.awaiting_cents_by_currency} cents />
          </div>
        ) : null}
      </ContentPanel>

      <ContentPanel title="Your properties" description="Portfolio mix">
        <div className="flex flex-col gap-3">
          <StatRow label="Total" value={props.total ?? 0} />
          <StatRow label="Active" value={props.active ?? 0} />
          <StatRow label="Rented" value={props.rented ?? 0} />
          <StatRow label="Pending verification" value={props.pending ?? 0} />
          <StatRow label="Inactive" value={props.inactive ?? 0} />
          <StatRow
            label="Occupancy"
            value={`${rentals.occupancy_rate ?? 0}%`}
          />
        </div>
      </ContentPanel>

      <ContentPanel title="Rental income" description="Estimated monthly from rented units">
        <div className="flex flex-col gap-3">
          <StatRow label="Accepted leases" value={rentals.accepted_leases ?? 0} />
          <StatRow label="Queue requests" value={rentals.queue_active ?? 0} />
          <div className="border-t pt-3">
            <p className="mb-2 text-xs font-medium text-muted-foreground">
              Rented monthly income
            </p>
            <CurrencyList
              map={rentals.rented_monthly_by_currency}
              empty="No rented units yet"
            />
          </div>
          <div className="border-t pt-3">
            <p className="mb-2 text-xs font-medium text-muted-foreground">
              Full portfolio ask rent
            </p>
            <CurrencyList
              map={rentals.portfolio_value_by_currency}
              empty="No priced listings"
            />
          </div>
        </div>
      </ContentPanel>
    </div>
  );
}

function TenantFinancePanels({ finance }) {
  const requests = finance?.requests || {};
  const leases = finance?.leases || {};

  return (
    <div className="grid gap-4 px-4 lg:grid-cols-2 lg:px-6">
      <ContentPanel title="Your rental requests" description="Queue and outcomes">
        <div className="flex flex-col gap-3">
          <StatRow label="In queue" value={requests.active_queue ?? 0} />
          <StatRow label="Pending" value={requests.pending ?? 0} />
          <StatRow label="Under review" value={requests.under_review ?? 0} />
          <StatRow label="Accepted" value={requests.accepted ?? 0} />
          <StatRow label="Rejected" value={requests.rejected ?? 0} />
          <StatRow label="Cancelled" value={requests.cancelled ?? 0} />
        </div>
      </ContentPanel>

      <ContentPanel
        title="Accepted leases"
        description="Monthly rent on properties you were accepted for"
      >
        <div className="mb-3">
          <CurrencyList
            map={leases.monthly_rent_by_currency}
            empty="No accepted leases yet"
          />
        </div>
        {(leases.items || []).length ? (
          <ul className="flex flex-col gap-2 border-t pt-3">
            {leases.items.map((item) => (
              <li
                key={item.request_id}
                className="flex items-start justify-between gap-2 text-sm"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium">{item.title || "Property"}</p>
                  <p className="text-xs text-muted-foreground">
                    {item.city || "—"}
                  </p>
                </div>
                <span className="shrink-0 tabular-nums">
                  {formatMoney(item.price, item.currency || "ETB")}
                </span>
              </li>
            ))}
          </ul>
        ) : null}
      </ContentPanel>
    </div>
  );
}

export function FinancialOverview({ scope, finance, isLoading = false }) {
  if (isLoading) {
    return (
      <div className="px-4 text-sm text-muted-foreground lg:px-6">
        Loading financial overview…
      </div>
    );
  }

  if (!finance) return null;

  if (scope === "admin") return <AdminFinancePanels finance={finance} />;
  if (scope === "landlord") return <LandlordFinancePanels finance={finance} />;
  if (scope === "tenant") return <TenantFinancePanels finance={finance} />;
  return null;
}

export function buildFinanceCards({ scope, finance, metrics }) {
  if (scope === "admin" && finance) {
    const mrrMap = finance.subscriptions?.mrr_cents_by_currency || {};
    const paidMap = finance.billing?.paid_cents_by_currency || {};
    const rentedMap = finance.rentals?.rented_monthly_by_currency || {};
    const mrrCurrency = primaryCurrency(mrrMap);
    const paidCurrency = primaryCurrency(paidMap);
    const rentCurrency = primaryCurrency(rentedMap);

    return [
      {
        description: "MRR",
        valueLabel: formatMoney(mrrMap[mrrCurrency], mrrCurrency, { cents: true }),
        badge: `${finance.subscriptions?.active ?? 0} active`,
        trendUp: (finance.subscriptions?.active ?? 0) > 0,
        footerTitle: "Monthly recurring subscription revenue",
        footerHint: `${finance.subscriptions?.pending ?? 0} pending · ${finance.subscriptions?.trialing ?? 0} trialing`,
      },
      {
        description: "Paid revenue",
        valueLabel: formatMoney(paidMap[paidCurrency], paidCurrency, {
          cents: true,
        }),
        badge: `${finance.billing?.paid_count ?? 0} invoices`,
        trendUp: (finance.billing?.paid_count ?? 0) > 0,
        footerTitle: "Lifetime confirmed subscription payments",
        footerHint: `${finance.billing?.awaiting_count ?? 0} awaiting confirmation`,
      },
      {
        description: "Rented monthly",
        valueLabel: formatMoney(rentedMap[rentCurrency], rentCurrency),
        badge: `${finance.rentals?.rented ?? 0} units`,
        trendUp: (finance.rentals?.rented ?? 0) > 0,
        footerTitle: "Ask rent on currently rented properties",
        footerHint: `${finance.rentals?.occupancy_rate ?? 0}% occupancy`,
      },
      {
        description: "Occupancy",
        valueLabel: `${finance.rentals?.occupancy_rate ?? 0}%`,
        badge: `${finance.rentals?.queue_active ?? 0} in queue`,
        trendUp: (finance.rentals?.occupancy_rate ?? 0) >= 50,
        footerTitle: "Rented vs active + rented listings",
        footerHint: `${finance.rentals?.accepted_requests ?? 0} accepted leases`,
      },
    ];
  }

  if (scope === "landlord" && finance) {
    const incomeMap = finance.rentals?.rented_monthly_by_currency || {};
    const currency = primaryCurrency(incomeMap);
    const sub = finance.subscription;
    return [
      {
        description: "Subscription",
        valueLabel: sub?.plan_name || "None",
        badge: sub?.status || "inactive",
        trendUp: sub?.status === "active" || sub?.status === "trialing",
        footerTitle: sub
          ? formatMoney(sub.monthly_cents, sub.currency, { cents: true })
          : "No active plan",
        footerHint: sub?.expires_at
          ? `Expires ${new Date(sub.expires_at).toLocaleDateString()}`
          : "Subscribe to unlock more listings",
      },
      {
        description: "Properties",
        valueLabel: String(finance.properties?.total ?? 0),
        badge: `${finance.properties?.rented ?? 0} rented`,
        trendUp: (finance.properties?.total ?? 0) > 0,
        footerTitle: `${finance.properties?.active ?? 0} active listings`,
        footerHint: `${finance.properties?.pending ?? 0} pending verification`,
      },
      {
        description: "Rental income",
        valueLabel: formatMoney(incomeMap[currency], currency),
        badge: `${finance.rentals?.occupancy_rate ?? 0}% occ.`,
        trendUp: (finance.properties?.rented ?? 0) > 0,
        footerTitle: "Monthly from rented units",
        footerHint: `${finance.rentals?.queue_active ?? 0} queue requests`,
      },
      {
        description: "Billing pending",
        valueLabel: String(finance.billing?.awaiting_count ?? 0),
        badge: "invoices",
        trendUp: (finance.billing?.awaiting_count ?? 0) === 0,
        footerTitle:
          (finance.billing?.awaiting_count ?? 0) > 0
            ? "Waiting for admin confirmation"
            : "No pending payments",
        footerHint: "Paid invoices appear under Your subscription",
      },
    ];
  }

  if (scope === "tenant" && finance) {
    const rentMap = finance.leases?.monthly_rent_by_currency || {};
    const currency = primaryCurrency(rentMap);
    return [
      {
        description: "In queue",
        valueLabel: String(finance.requests?.active_queue ?? 0),
        badge: "requests",
        trendUp: true,
        footerTitle: "Active rental requests",
        footerHint: `${finance.requests?.pending ?? 0} pending · ${finance.requests?.under_review ?? 0} under review`,
      },
      {
        description: "Accepted",
        valueLabel: String(finance.requests?.accepted ?? 0),
        badge: "leases",
        trendUp: (finance.requests?.accepted ?? 0) > 0,
        footerTitle: "Requests accepted by landlords",
        footerHint: `${finance.requests?.rejected ?? 0} rejected`,
      },
      {
        description: "Monthly rent",
        valueLabel: formatMoney(rentMap[currency], currency),
        badge: currency,
        trendUp: (finance.leases?.count ?? 0) > 0,
        footerTitle: "On accepted properties",
        footerHint: "Based on listing ask prices",
      },
      {
        description: "Cancelled",
        valueLabel: String(finance.requests?.cancelled ?? 0),
        badge: "requests",
        trendUp: true,
        footerTitle: "Withdrawn or cancelled requests",
        footerHint: "Browse listings to join a new queue",
      },
    ];
  }

  // Fallback operational cards from admin metrics
  return null;
}
