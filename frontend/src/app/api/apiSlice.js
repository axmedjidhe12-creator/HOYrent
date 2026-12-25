import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { env } from "@/config/env";
import { setCredentials, logOut } from "@/features/auth/store/authSlice";
import { setBranding } from "@/features/settings/store/brandingSlice";
import { tagTypes } from "./tagTypes";
import { withEncryptedPasswords, PasswordEncryptionError } from "@/utils/passwordEncryption";

const rawBaseQuery = fetchBaseQuery({
  baseUrl: env.apiUrl,
  credentials: "include",
  prepareHeaders: (headers, { getState }) => {
    const token = getState().auth.token;
    if (token) {
      headers.set("authorization", `Bearer ${token}`);
    }
    return headers;
  },
});

/** Every request goes out with its passwords encrypted, each attempt with a challenge of its own. */
async function baseQuery(args, api, extraOptions) {
  let sent;
  try {
    sent = await withEncryptedPasswords(args);
  } catch (error) {
    if (!(error instanceof PasswordEncryptionError)) throw error;
    // The same shape as a server answer, so the pages show it like any other message.
    return { data: { error: true, message: error.message } };
  }
  return rawBaseQuery(sent, api, extraOptions);
}

async function refreshAccessToken() {
  try {
    const response = await fetch(`${env.apiUrl}/api/user/token/reqtoken`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
    });

    if (!response.ok) return null;
    return response.json();
  } catch {
    return null;
  }
}

const baseQueryWithReauth = async (args, api, extraOptions) => {
  let result = await baseQuery(args, api, extraOptions);

  if (result?.error?.status === 403) {
    const refreshResult = await refreshAccessToken();
    if (refreshResult?.accessToken && refreshResult?.user) {
      api.dispatch(
        setCredentials({
          user: refreshResult.user,
          accessToken: refreshResult.accessToken,
        })
      );
      if (refreshResult?.branding && !refreshResult.branding.error) {
        api.dispatch(setBranding(refreshResult.branding));
      }
      result = await baseQuery(args, api, extraOptions);
    } else {
      api.dispatch(logOut());
    }
  }

  return result;
};

export const apiSlice = createApi({
  reducerPath: "api",
  baseQuery: baseQueryWithReauth,
  tagTypes,
  endpoints: () => ({}),
});
