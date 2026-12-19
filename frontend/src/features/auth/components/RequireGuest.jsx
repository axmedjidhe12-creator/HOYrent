import { useSelector } from "react-redux";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import {
  selectCurrentToken,
  selectCurrentUser,
} from "@/features/auth/store/authSlice";
import { getReturnPath } from "@/features/auth/utils/returnPath";
import { isTenantApplicant } from "@/utils/rentalQueue";
import { usePermissions } from "@/hooks/usePermissions";
import { useNavigation } from "@/config/navigation";

/**
 * Sign-in pages for visitors only. Once signed in, a tenant goes back to the listing
 * they came from; everyone else opens the first page their role allows.
 */
export default function RequireGuest() {
  const token = useSelector(selectCurrentToken);
  const user = useSelector(selectCurrentUser);
  const { initialPath } = useNavigation();
  const { canAccess, isSuperAdmin } = usePermissions();
  const { state } = useLocation();

  if (token && user) {
    const returnPath = isTenantApplicant(canAccess, isSuperAdmin)
      ? getReturnPath(state)
      : null;
    const destination =
      returnPath ||
      (initialPath && initialPath !== "/" ? initialPath : "/dashboard");
    return <Navigate to={destination} replace />;
  }

  return <Outlet />;
}
