import { cn } from "@/lib/utils";

/**
 * HOOYrent status pill colors (from the design system).
 * Each tone has a light and dark variant.
 */
const TONES = {
  success: "bg-emerald-50 text-emerald-800 ring-emerald-600/15 dark:bg-emerald-500/15 dark:text-emerald-300",
  warning: "bg-orange-50 text-orange-800 ring-orange-600/15 dark:bg-orange-500/15 dark:text-orange-300",
  info: "bg-blue-50 text-blue-800 ring-blue-600/15 dark:bg-blue-500/15 dark:text-blue-300",
  brand: "bg-[#EBF1FF] text-[#1E3A5F] ring-[#1E3A5F]/15 dark:bg-[#92ACD8]/15 dark:text-[#92ACD8]",
  violet: "bg-violet-50 text-violet-800 ring-violet-600/15 dark:bg-violet-500/15 dark:text-violet-300",
  danger: "bg-red-50 text-red-800 ring-red-600/15 dark:bg-red-500/15 dark:text-red-300",
  neutral: "bg-slate-100 text-slate-600 ring-slate-500/15 dark:bg-slate-500/15 dark:text-slate-300",
};

/** Status value → tone. Covers properties, rental requests, landlords, subscriptions and billing. */
const STATUS_TONE = {
  // property
  pending_verification: "warning",
  active: "success",
  rented: "brand",
  inactive: "neutral",
  // rental request / queue
  pending: "warning",
  under_review: "info",
  accepted: "success",
  rejected: "danger",
  expired: "neutral",
  cancelled: "neutral",
  // landlord verification
  verified: "success",
  unverified: "warning",
  // subscription
  trialing: "violet",
  // billing
  pending_payment: "warning",
  awaiting_confirmation: "info",
  paid: "success",
  failed: "danger",
  refunded: "neutral",
  // human resources
  on_probation: "violet",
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
  finalized: "brand",
  partially_paid: "warning",
  unpaid: "warning",
  disbursed: "info",
  repaid: "success",
  open: "success",
  closed: "neutral",
  filled: "brand",
  done: "success",
  skipped: "neutral",
  applied: "info",
  screening: "info",
  interview: "violet",
  offered: "brand",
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
        "inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ring-1 ring-inset",
        TONES[resolvedTone],
        className
      )}
    >
      <span className="size-1.5 rounded-full bg-current opacity-70" aria-hidden="true" />
      {label ?? formatStatus(status)}
    </span>
  );
}
