import { createSlice } from "@reduxjs/toolkit";

const AUTH_STORAGE_KEY = "hoyrent_auth";

function loadAuthFromStorage() {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    return raw ? JSON.parse(raw) : { user: null, token: null };
  } catch {
    return { user: null, token: null };
  }
}

function saveAuthToStorage(user, token) {
  if (user && token) {
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify({ user, token }));
  } else {
    localStorage.removeItem(AUTH_STORAGE_KEY);
  }
}

const persisted = loadAuthFromStorage();

const authSlice = createSlice({
  name: "auth",
  initialState: {
    user: persisted.user,
    token: persisted.token,
  },
  reducers: {
    setCredentials: (state, action) => {
      const { user, accessToken } = action.payload;
      state.user = user;
      state.token = accessToken;
      saveAuthToStorage(user, accessToken);
    },
    logOut: (state) => {
      state.user = null;
      state.token = null;
      saveAuthToStorage(null, null);
    },
    updateUser: (state, action) => {
      state.user = { ...state.user, ...action.payload };
      saveAuthToStorage(state.user, state.token);
    },
  },
});

export const { setCredentials, logOut, updateUser } = authSlice.actions;
export default authSlice.reducer;

export const selectCurrentUser = (state) => state.auth.user;
export const selectCurrentToken = (state) => state.auth.token;
export const selectCurrentPermissions = (state) =>
  state.auth.user?.permissions ?? [];
