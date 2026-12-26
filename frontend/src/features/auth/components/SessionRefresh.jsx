import { useEffect, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useRefreshTokenMutation } from "@/features/auth/api/authApiSlice";
import {
  setCredentials,
  logOut,
  sessionRestoreEnded,
  selectSessionRestoring,
} from "@/features/auth/store/authSlice";
import { setBranding } from "@/features/settings/store/brandingSlice";
import { Spinner } from "@/components/ui/spinner";

/**
 * The access token is never stored (see authSlice), so a returning visitor gets a new one here,
 * with the sign-in cookie, before any page opens. The same answer brings the person's current
 * permissions, role and branding.
 */
export default function SessionRefresh({ children }) {
  const dispatch = useDispatch();
  const restoring = useSelector(selectSessionRestoring);
  const [refreshToken] = useRefreshTokenMutation();
  const didRun = useRef(false);

  useEffect(() => {
    if (didRun.current || !restoring) return;
    didRun.current = true;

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
        } else {
          dispatch(logOut());
        }
      } catch (error) {
        // Refused (signed out, signed in elsewhere, run out): sign in again.
        // No answer at all (server down): the person stays known, and the next visit asks again.
        if (error?.status === 401 || error?.status === 403) dispatch(logOut());
        else dispatch(sessionRestoreEnded());
      }
    })();
  }, [restoring, refreshToken, dispatch]);

  if (restoring) {
    return (
      <div className="flex min-h-svh items-center justify-center">
        <Spinner className="size-6 text-muted-foreground" />
      </div>
    );
  }

  return children;
}
