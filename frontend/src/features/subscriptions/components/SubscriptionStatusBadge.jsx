import { StatusBadge } from "@/components/common/StatusBadge";

export function SubscriptionStatusBadge({ status }) {
  if (!status) return <StatusBadge status="none" label="None" tone="neutral" />;
  return <StatusBadge status={status} />;
}
