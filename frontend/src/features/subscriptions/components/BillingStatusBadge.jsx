import { StatusBadge } from "@/components/common/StatusBadge";

export function BillingStatusBadge({ status }) {
  if (!status) return <StatusBadge status="none" label="—" tone="neutral" />;
  return <StatusBadge status={status} />;
}
