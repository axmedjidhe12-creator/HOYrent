import { useEffect } from "react";
import { toast } from "sonner";
import { usePermissions } from "@/hooks/usePermissions";
import { Navigate } from "react-router-dom";
import { useNavigation } from "@/config/navigation";

export default function PermissionGuard({
  permissions = [],
  requireAll = false,
  fallback = null,
  redirectTo,
  silent = false,
  children,
}) {
  const { canAccess, canAccessAll } = usePermissions();
  const { initialPath } = useNavigation();

  const allowed = requireAll
    ? canAccessAll(permissions)
    : canAccess(permissions);

  const destination = redirectTo || initialPath || "/dashboard";

  useEffect(() => {
    if (!allowed && !silent) {
      toast.error("Access denied", {
        description: "You do not have permission to view this page.",
      });
    }
  }, [allowed, silent]);

  if (!allowed) {
    if (fallback) return fallback;
    return <Navigate to={destination} replace />;
  }

  return children;
}
