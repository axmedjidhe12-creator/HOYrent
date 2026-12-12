import { useSelector } from "react-redux";
import { selectCurrentPermissions } from "@/features/auth/store/authSlice";
import {
  hasPermission,
  hasAllPermissions,
  isSuperAdmin,
} from "@/utils/permissions";

export function usePermissions() {
  const permissions = useSelector(selectCurrentPermissions);

  return {
    permissions,
    isSuperAdmin: isSuperAdmin(permissions),
    canAccess: (required = []) => hasPermission(permissions, required),
    canAccessAll: (required = []) => hasAllPermissions(permissions, required),
  };
}
