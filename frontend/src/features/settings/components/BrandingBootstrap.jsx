import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { selectCurrentToken, selectCurrentUser } from "@/features/auth/store/authSlice";
import {
  useGetBrandingQuery,
  useGetPublicBrandingQuery,
} from "@/features/settings/api/brandingApiSlice";
import { setBranding } from "@/features/settings/store/brandingSlice";

export default function BrandingBootstrap() {
  const dispatch = useDispatch();
  const token = useSelector(selectCurrentToken);
  const user = useSelector(selectCurrentUser);
  const clientId = user?.client_id || 1;

  const { data: authBranding, isError: authError } = useGetBrandingQuery(
    undefined,
    { skip: !token }
  );
  const { data: publicBranding } = useGetPublicBrandingQuery(
    { client_id: clientId },
    {
      // Always allow public fallback for guests, or when auth branding fails
      skip: Boolean(token) && !authError && Boolean(authBranding) && !authBranding?.error,
    }
  );

  useEffect(() => {
    localStorage.removeItem("hoyrent_branding");
  }, []);

  useEffect(() => {
    const fromAuth =
      token && authBranding && !authBranding.error ? authBranding : null;
    const fromPublic =
      publicBranding && !publicBranding.error ? publicBranding : null;
    const branding = fromAuth || fromPublic;
    if (branding) {
      dispatch(setBranding(branding));
    }
  }, [authBranding, publicBranding, dispatch, token]);

  return null;
}
