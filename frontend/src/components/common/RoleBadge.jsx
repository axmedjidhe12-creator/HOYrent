import { Badge } from "@/components/ui/badge";

/** A user's role: neutral, except Super Admin, which is solid navy. */
export function RoleBadge({ role, className }) {
  const isSuperAdmin = /^super\s*admin$/i.test(role?.trim() ?? "");
  return (
    <Badge variant={isSuperAdmin ? "solid" : "role"} className={className}>
      {role || "No role"}
    </Badge>
  );
}
