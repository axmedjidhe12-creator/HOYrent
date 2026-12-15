import { ShieldCheckIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";

/** Marks a listing that HooyRent has verified. */
export function VerifiedBadge({ className }) {
  return (
    <Badge variant="solid" className={className}>
      <ShieldCheckIcon data-icon="inline-start" />
      Verified
    </Badge>
  );
}
