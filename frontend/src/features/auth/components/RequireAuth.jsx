import { useSelector } from "react-redux";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import {
  selectCurrentToken,
  selectCurrentUser,
} from "@/features/auth/store/authSlice";

export default function RequireAuth() {
  const token = useSelector(selectCurrentToken);
  const user = useSelector(selectCurrentUser);
  const location = useLocation();

  if (token && user) {
    return <Outlet />;
  }

  return <Navigate to="/auth/login" state={{ from: location }} replace />;
}
