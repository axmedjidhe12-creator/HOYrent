import { createSlice } from "@reduxjs/toolkit";

const AUTH_STORAGE_KEY = "hoyrent_auth";

// Only the signed-in person is kept between visits, never the access token: any script that got
// into a page could read localStorage. The token stays in memory, and each visit asks for a new one
// with the httpOnly cookie, which scripts cannot read (SessionRefresh).
function saveUserToStorage(user) {
  if (user) {
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify({ user }));
  } else {
    localStorage.removeItem(AUTH_STORAGE_KEY);
  }
}

function loadUserFromStorage() {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    const stored = raw ? JSON.parse(raw) : null;
    // Saved by an earlier version together with the token: keep the person, drop the token.
    if (stored?.token) saveUserToStorage(stored.user ?? null);
    return stored?.user ?? null;
  } catch {
    return null;
  }
}

const persistedUser = loadUserFromStorage();

const authSlice = createSlice({
  name: "auth",
  initialState: {
    user: persistedUser,
    token: null,
    // True while a returning visitor's session is being asked for; the pages wait for it.
    restoring: Boolean(persistedUser),
  },
  reducers: {
    setCredentials: (state, action) => {
      const { user, accessToken } = action.payload;
      state.user = user;
      state.token = accessToken;
      state.restoring = false;
      saveUserToStorage(user);
    },
    logOut: (state) => {
      state.user = null;
      state.token = null;
      state.restoring = false;
      saveUserToStorage(null);
    },
    updateUser: (state, action) => {
      state.user = { ...state.user, ...action.payload };
      saveUserToStorage(state.user);
    },
    // The server could not be reached: the pages open signed out, and the next visit asks again.
    sessionRestoreEnded: (state) => {
      state.restoring = false;
    },
  },
});

export const { setCredentials, logOut, updateUser, sessionRestoreEnded } = authSlice.actions;
export default authSlice.reducer;

export const selectCurrentUser = (state) => state.auth.user;
export const selectCurrentToken = (state) => state.auth.token;
export const selectSessionRestoring = (state) => state.auth.restoring;
export const selectCurrentPermissions = (state) =>
  state.auth.user?.permissions ?? [];
