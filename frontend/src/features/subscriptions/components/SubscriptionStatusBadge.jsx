import { Badge } from "@/components/ui/badge";
import { displaySubscriptionStatus } from "../utils/subscriptionStatus";

const VARIANT = {
  active: "default",
  trialing: "secondary",
  pending: "outline",
  cancelled: "destructive",
  expired: "destructive",
};

export function SubscriptionStatusBadge({ status, expiresAt }) {
  if (!status) return <Badge variant="outline">None</Badge>;
  const shown = displaySubscriptionStatus(status, expiresAt);
  return (
    <Badge variant={VARIANT[shown] || "outline"} className="capitalize">
      {shown}
    </Badge>
  );
}
