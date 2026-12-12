import { useEffect, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useRefreshTokenMutation } from "@/features/auth/api/authApiSlice";
import {
  setCredentials,
  selectCurrentToken,
} from "@/features/auth/store/authSlice";
import { setBranding } from "@/features/settings/store/brandingSlice";

/**
 * Refreshes the session (and therefore permissions/role/branding) once on
 * every app load. Without this, a page refresh keeps the stale user cached in
 * localStorage until the access token expires or the user logs in again.
 */
export default function SessionRefresh({ children }) {
  const dispatch = useDispatch();
  const token = useSelector(selectCurrentToken);
  const [refreshToken] = useRefreshTokenMutation();
  const didRun = useRef(false);

  useEffect(() => {
    if (didRun.current) return;
    didRun.current = true;
    if (!token) return;

    (async () => {
      try {
        const result = await refreshToken().unwrap();
        if (result?.accessToken && result?.user) {
          dispatch(
            setCredentials({
              user: result.user,
              accessToken: result.accessToken,
            })
          );
          if (result?.branding && !result.branding.error) {
            dispatch(setBranding(result.branding));
          }
        }
      } catch {
        // Keep the existing session; it will be re-validated on the next
        // authenticated request (401/403 -> reauth flow).
      }
    })();
  }, [token, refreshToken, dispatch]);

  return children;
}
