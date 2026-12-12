import { Badge } from "@/components/ui/badge";

const VARIANT = {
  pending_payment: "outline",
  awaiting_confirmation: "secondary",
  paid: "default",
  failed: "destructive",
  cancelled: "outline",
  refunded: "outline",
};

const LABEL = {
  pending_payment: "Pending payment",
  awaiting_confirmation: "Awaiting confirmation",
  paid: "Paid",
  failed: "Failed",
  cancelled: "Cancelled",
  refunded: "Refunded",
};

export function BillingStatusBadge({ status }) {
  if (!status) return <Badge variant="outline">—</Badge>;
  return (
    <Badge variant={VARIANT[status] || "outline"}>
      {LABEL[status] || status}
    </Badge>
  );
}
