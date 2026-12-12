import { useSelector } from "react-redux";
import { Navigate, Outlet } from "react-router-dom";
import {
  selectCurrentToken,
  selectCurrentUser,
} from "@/features/auth/store/authSlice";
import { useNavigation } from "@/config/navigation";

export default function RequireGuest() {
  const token = useSelector(selectCurrentToken);
  const user = useSelector(selectCurrentUser);
  const { initialPath } = useNavigation();

  if (token && user) {
    const destination =
      initialPath && initialPath !== "/" ? initialPath : "/dashboard";
    return <Navigate to={destination} replace />;
  }

  return <Outlet />;
}
