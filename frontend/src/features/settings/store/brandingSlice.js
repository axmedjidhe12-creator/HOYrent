import { createSlice } from "@reduxjs/toolkit";
import { applyBranding } from "../utils/branding";
import { DEFAULT_BRANDING } from "../utils/brandingDefaults";

const initialState = {
  ...DEFAULT_BRANDING,
  colors: {
    light: { ...DEFAULT_BRANDING.colors.light },
    dark: { ...DEFAULT_BRANDING.colors.dark },
  },
};

const brandingSlice = createSlice({
  name: "branding",
  initialState,
  reducers: {
    setBrandingField: (state, action) => {
      const { key, value } = action.payload;
      state[key] = value;
    },
    setBrandingColor: (state, action) => {
      const { mode, key, value } = action.payload;
      state.colors[mode][key] = value;
    },
    setBranding: (state, action) => {
      const payload = action.payload;
      state.appName = payload.appName ?? state.appName;
      state.tagline = payload.tagline ?? state.tagline;
      state.logoUrl = payload.logoUrl ?? state.logoUrl;
      state.fontFamily = payload.fontFamily ?? state.fontFamily;
      state.fontSize = payload.fontSize ?? state.fontSize;
      state.controlSize = payload.controlSize ?? state.controlSize;
      state.radius = payload.radius ?? state.radius;
      state.colors = {
        light: {
          ...state.colors.light,
          ...(payload.colors?.light ?? {}),
        },
        dark: {
          ...state.colors.dark,
          ...(payload.colors?.dark ?? {}),
        },
      };
    },
    resetBranding: () => ({
      ...DEFAULT_BRANDING,
      colors: {
        light: { ...DEFAULT_BRANDING.colors.light },
        dark: { ...DEFAULT_BRANDING.colors.dark },
      },
    }),
  },
});

export const selectBranding = (state) => state.branding;
export const selectAppName = (state) => state.branding.appName;
export const selectAppTagline = (state) => state.branding.tagline;

export const { setBrandingField, setBrandingColor, setBranding, resetBranding } =
  brandingSlice.actions;

export default brandingSlice.reducer;

export function initBranding(theme = "light") {
  applyBranding(initialState, theme);
  return initialState;
}
