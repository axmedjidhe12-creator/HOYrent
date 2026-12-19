import { countChip } from "@/lib/countChip";
import { plural } from "@/lib/plural";
import { formatMoney, primaryCurrency } from "@/features/dashboard/utils/formatMoney";

/** Summary cards for the signed-in role, or null when only the admin metrics are known. */
export function buildFinanceCards({ scope, finance }) {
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
        chip: countChip(finance.subscriptions?.active, `${finance.subscriptions?.active ?? 0} active`),
        footerTitle: "Monthly recurring subscription revenue",
        footerHint: `${finance.subscriptions?.pending ?? 0} pending · ${finance.subscriptions?.trialing ?? 0} trialing`,
      },
      {
        description: "Paid revenue",
        valueLabel: formatMoney(paidMap[paidCurrency], paidCurrency, {
          cents: true,
        }),
        chip: { label: plural(finance.billing?.paid_count, "invoice") },
        footerTitle: "Lifetime confirmed subscription payments",
        footerHint: `${finance.billing?.awaiting_count ?? 0} awaiting confirmation`,
      },
      {
        description: "Rented monthly",
        valueLabel: formatMoney(rentedMap[rentCurrency], rentCurrency),
        chip: { label: plural(finance.rentals?.rented, "unit") },
        footerTitle: "Ask rent on currently rented properties",
        footerHint: `${finance.rentals?.occupancy_rate ?? 0}% occupancy`,
      },
      {
        description: "Occupancy",
        valueLabel: `${finance.rentals?.occupancy_rate ?? 0}%`,
        chip: { label: `${finance.rentals?.queue_active ?? 0} in queue` },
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
        chip: { status: sub?.status || "inactive" },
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
        chip: { label: `${finance.properties?.rented ?? 0} rented` },
        footerTitle: `${finance.properties?.active ?? 0} active listings`,
        footerHint: `${finance.properties?.pending ?? 0} pending verification`,
      },
      {
        description: "Rental income",
        valueLabel: formatMoney(incomeMap[currency], currency),
        chip: { label: `${finance.rentals?.occupancy_rate ?? 0}% occupied` },
        footerTitle: "Monthly from rented units",
        footerHint: `${finance.rentals?.queue_active ?? 0} queue requests`,
      },
      {
        description: "Billing pending",
        valueLabel: String(finance.billing?.awaiting_count ?? 0),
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
        featured: true,
        footerTitle: "Active rental requests",
        footerHint: `${finance.requests?.pending ?? 0} pending · ${finance.requests?.under_review ?? 0} under review`,
      },
      {
        description: "Accepted",
        valueLabel: String(finance.requests?.accepted ?? 0),
        chip: countChip(finance.requests?.accepted, plural(finance.requests?.accepted ?? 0, "lease")),
        footerTitle: "Requests accepted by landlords",
        footerHint: `${finance.requests?.rejected ?? 0} rejected`,
      },
      {
        description: "Monthly rent",
        valueLabel: formatMoney(rentMap[currency], currency),
        footerTitle: "On accepted properties",
        footerHint: "Based on listing ask prices",
      },
      {
        description: "Cancelled",
        valueLabel: String(finance.requests?.cancelled ?? 0),
        footerTitle: "Withdrawn or cancelled requests",
        footerHint: "Browse listings to join a new queue",
      },
    ];
  }

  // Fallback operational cards from admin metrics
  return null;
}
