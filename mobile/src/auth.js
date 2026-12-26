import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import * as SecureStore from "expo-secure-store";

import { bindSession, renew, request } from "./api";
import { forgetPushToken } from "./push";

const STORAGE_KEY = "session";
const AuthContext = createContext(null);

// Only the refresh token and the user are stored: the secure store is meant for short values,
// and a new access token, with the person's permissions, is asked for when the app opens.
const save = (session) =>
  session
    ? SecureStore.setItemAsync(
        STORAGE_KEY,
        JSON.stringify({ refreshToken: session.refreshToken, user: toStoredUser(session.user) }),
      )
    : SecureStore.deleteItemAsync(STORAGE_KEY);

const toStoredUser = (user) => ({
  id: user.id,
  first_name: user.first_name,
  last_name: user.last_name,
  username: user.username,
  email: user.email,
  phone: user.phone,
  role: user.role,
  active: user.active,
  confirmed: user.confirmed,
  gender: user.gender,
  date_of_birth: user.date_of_birth,
  about_me: user.about_me,
  img_url: user.img_url,
});

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [ready, setReady] = useState(false);
  // Counts the times the server refused the session, so that the app can ask for a login.
  const [ended, setEnded] = useState(0);
  const expire = useCallback(() => setEnded((count) => count + 1), []);
  // "Remember me": when off, the session lasts only while the app is open.
  const remember = useRef(true);

  const apply = useCallback((next) => {
    const stored = next
      ? { ...next, user: { ...toStoredUser(next.user), permissions: next.user.permissions ?? [] } }
      : null;
    bindSession(stored, apply, expire);
    setSession(stored);
    save(remember.current ? stored : null).catch(() => {});
  }, [expire]);

  useEffect(() => {
    SecureStore.getItemAsync(STORAGE_KEY)
      .then((raw) => {
        if (!raw) return;
        apply(JSON.parse(raw));
        // Not awaited: without the server the app still opens.
        renew().catch(() => {});
      })
      .catch(() => {})
      .finally(() => setReady(true));
  }, [apply]);

  const login = useCallback(
    async (userOrEmail, password, keep = true) => {
      const data = await request("/api/auth/login", {
        method: "POST",
        body: { userOrEmail, password },
      });
      // The server can also answer with a message only, e.g. when it wants the device checked.
      if (!data?.accessToken) throw new Error(data?.message || "Login failed");
      remember.current = keep;
      apply({ accessToken: data.accessToken, refreshToken: data.rt, user: data.user });
      return data.user;
    },
    [apply],
  );

  // The server signs a new account in straight away, so no second login is needed.
  const register = useCallback(
    async (form) => {
      const data = await request("/api/auth/register", {
        method: "POST",
        body: { ...form, device: "HooyRent app" },
      });
      if (!data?.accessToken || !data?.user) throw new Error(data?.message || "Registration failed");
      remember.current = true;
      apply({ accessToken: data.accessToken, refreshToken: data.rt, user: data.user });
      return data.user;
    },
    [apply],
  );

  const logout = useCallback(async () => {
    // First, while still signed in: this phone stops getting the person's notifications.
    await forgetPushToken();
    // The app keeps no cookie, so the token to cancel on the server goes in the request.
    await request("/api/user/logout", { method: "DELETE", body: { token: session?.refreshToken } }).catch(() => {});
    apply(null);
  }, [apply, session]);

  const value = useMemo(
    // `reload` asks the server for the person's details again, e.g. after a new picture.
    () => ({ user: session?.user ?? null, ready, ended, login, register, logout, reload: renew }),
    [session, ready, ended, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
