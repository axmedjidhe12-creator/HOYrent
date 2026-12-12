import { Badge } from "@/components/ui/badge";

const VARIANT = {
  active: "default",
  trialing: "secondary",
  pending: "outline",
  cancelled: "destructive",
};

export function SubscriptionStatusBadge({ status }) {
  if (!status) return <Badge variant="outline">None</Badge>;
  return (
    <Badge variant={VARIANT[status] || "outline"} className="capitalize">
      {status}
    </Badge>
  );
}
