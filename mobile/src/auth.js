import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import * as SecureStore from "expo-secure-store";

import { bindSession, request } from "./api";

const STORAGE_KEY = "session";
const AuthContext = createContext(null);

// Only the refresh token and the user are stored: the secure store is meant for short values,
// and a new access token is asked for when it is needed.
const save = (session) =>
  session
    ? SecureStore.setItemAsync(
        STORAGE_KEY,
        JSON.stringify({ refreshToken: session.refreshToken, user: session.user }),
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
});

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [ready, setReady] = useState(false);

  const apply = useCallback((next) => {
    const stored = next ? { ...next, user: toStoredUser(next.user) } : null;
    bindSession(stored, apply);
    setSession(stored);
    save(stored).catch(() => {});
  }, []);

  useEffect(() => {
    SecureStore.getItemAsync(STORAGE_KEY)
      .then((raw) => raw && apply(JSON.parse(raw)))
      .catch(() => {})
      .finally(() => setReady(true));
  }, [apply]);

  const login = useCallback(
    async (userOrEmail, password) => {
      const data = await request("/api/auth/login", {
        method: "POST",
        body: { userOrEmail, password },
      });
      // The server can also answer with a message only, e.g. when it wants the device checked.
      if (!data?.accessToken) throw new Error(data?.message || "Login failed");
      apply({ accessToken: data.accessToken, refreshToken: data.rt, user: data.user });
    },
    [apply],
  );

  const logout = useCallback(async () => {
    await request("/api/user/logout", { method: "DELETE" }).catch(() => {});
    apply(null);
  }, [apply]);

  const value = useMemo(
    () => ({ user: session?.user ?? null, ready, login, logout }),
    [session, ready, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
