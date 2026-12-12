import { configureStore, createListenerMiddleware } from "@reduxjs/toolkit";
import { setupListeners } from "@reduxjs/toolkit/query";
import { apiSlice } from "./api/apiSlice";
import authReducer, {
  logOut,
} from "@/features/auth/store/authSlice";
import brandingReducer from "@/features/settings/store/brandingSlice";
import commonReducer from "./slices/commonSlice";
import "./registerApiSlices";

const listenerMiddleware = createListenerMiddleware();

// Only clear RTK Query on logout. Resetting on every setCredentials (including
// SessionRefresh) wiped branding and other caches mid-load for non-admin roles.
listenerMiddleware.startListening({
  matcher: logOut.match,
  effect: (_action, api) => {
    api.dispatch(apiSlice.util.resetApiState());
  },
});

export const store = configureStore({
  reducer: {
    auth: authReducer,
    branding: brandingReducer,
    common: commonReducer,
    [apiSlice.reducerPath]: apiSlice.reducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware()
      .prepend(listenerMiddleware.middleware)
      .concat(apiSlice.middleware),
  devTools: import.meta.env.DEV,
});

setupListeners(store.dispatch);
