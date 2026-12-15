import { StatusBadge } from "@/components/common/StatusBadge";
import { displaySubscriptionStatus } from "../utils/subscriptionStatus";

export function SubscriptionStatusBadge({ status, expiresAt }) {
  if (!status) return <StatusBadge label="None" />;
  return <StatusBadge status={displaySubscriptionStatus(status, expiresAt)} />;
}
