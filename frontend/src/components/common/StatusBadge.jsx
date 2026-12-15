import { cn } from "@/lib/utils";

/** Status pill colours. The tokens carry their own light and dark values. */
const TONES = {
  success: "border-success/30 bg-success-subtle text-success",
  warning: "border-warning/30 bg-warning-subtle text-warning",
  danger: "border-danger/30 bg-danger-subtle text-danger",
  info: "border-info/30 bg-info-subtle text-info",
  neutral: "border-border bg-background-subtle text-foreground-secondary",
};

/** Status value → tone. Covers properties, rental requests, landlords, subscriptions and billing. */
const STATUS_TONE = {
  // property
  pending_verification: "warning",
  active: "success",
  rented: "info",
  inactive: "neutral",
  // rental request / queue
  pending: "warning",
  under_review: "info",
  accepted: "success",
  rejected: "danger",
  expired: "neutral",
  cancelled: "danger",
  // landlord verification
  verified: "success",
  unverified: "warning",
  // subscription
  trialing: "info",
  // billing
  pending_payment: "warning",
  awaiting_confirmation: "warning",
  paid: "success",
  failed: "danger",
  refunded: "neutral",
  // human resources
  on_probation: "info",
  on_leave: "info",
  suspended: "warning",
  resigned: "neutral",
  terminated: "danger",
  retired: "neutral",
  archived: "neutral",
  present: "success",
  absent: "danger",
  late: "warning",
  half_day: "warning",
  holiday: "neutral",
  weekend: "neutral",
  off_day: "neutral",
  approved: "success",
  info_requested: "info",
  draft: "neutral",
  calculated: "info",
  finalized: "success",
  partially_paid: "warning",
  unpaid: "warning",
  disbursed: "info",
  repaid: "success",
  open: "success",
  closed: "neutral",
  filled: "success",
  done: "success",
  skipped: "neutral",
  applied: "info",
  screening: "info",
  interview: "info",
  offered: "info",
  hired: "success",
  withdrawn: "neutral",
};

/** "under_review" → "Under review" */
function formatStatus(status) {
  if (!status) return "—";
  const text = String(status).replace(/_/g, " ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function StatusBadge({ status, label, tone, className }) {
  const resolvedTone = tone || STATUS_TONE[status] || "neutral";
  return (
    <span
      className={cn(
        "inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
        TONES[resolvedTone],
        className
      )}
    >
      <span className="size-1.5 rounded-full bg-current opacity-70" aria-hidden="true" />
      {label ?? formatStatus(status)}
    </span>
  );
}
