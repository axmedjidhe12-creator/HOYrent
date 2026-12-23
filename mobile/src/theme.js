// The website's colours (frontend/src/styles/tokens.css), as used by the app's Stitch design.
// Screens take colours from useTheme(), never as raw values.
import { createContext, useContext, useMemo } from "react";
import { StyleSheet, useColorScheme } from "react-native";

const brand = {
  orange: "#F97316",
  white: "#FFFFFF",
  // Behind a photograph opened over the whole screen.
  viewer: "#000000",
};

const light = {
  ...brand,
  brandNavy: "#161C2E",
  background: "#FFFFFF",
  subtle: "#F4F6FA",
  card: "#FFFFFF",
  popover: "#FFFFFF",
  mutedSurface: "#EEF1F8",
  border: "#E3E7EF",
  borderInput: "#818B9F",
  borderStrong: "#161C2E",
  text: "#161C2E",
  textSecondary: "#475467",
  muted: "#646E83",
  primary: "#F97316",
  onPrimary: "#161C2E",
  primaryPressed: "#EA580C",
  secondary: "#161C2E",
  onSecondary: "#FFFFFF",
  accentText: "#C2410C",
  accentTextLarge: "#EA580C",
  accentSubtle: "#FFEDD5",
  success: "#027A48",
  successSubtle: "#ECFDF3",
  warning: "#B54708",
  warningSubtle: "#FFFAEB",
  danger: "#B42318",
  dangerSubtle: "#FEF3F2",
  dangerSolid: "#B42318",
  info: "#4A5A85",
  infoSubtle: "#EEF1F8",
  overlay: "rgba(12, 16, 32, 0.6)",
  scrim: "rgba(0, 0, 0, 0.6)",
  avatar: "#161C2E",
  onAvatar: "#FFFFFF",
  onTone: "#FFFFFF",
};

const dark = {
  ...brand,
  brandNavy: "#F4F6FA",
  background: "#0C1020",
  subtle: "#11172B",
  card: "#141B33",
  popover: "#1B2440",
  mutedSurface: "#1B2440",
  border: "#2A3558",
  borderInput: "#616E94",
  borderStrong: "#616E94",
  text: "#F4F6FA",
  textSecondary: "#B4BCD0",
  muted: "#8D97B0",
  primary: "#F97316",
  onPrimary: "#161C2E",
  primaryPressed: "#FB923C",
  secondary: "#232C47",
  onSecondary: "#F4F6FA",
  accentText: "#FB923C",
  accentTextLarge: "#FB923C",
  accentSubtle: "#3A2412",
  success: "#6CE9A6",
  successSubtle: "#0B2E22",
  warning: "#FEC84B",
  warningSubtle: "#3A2A07",
  danger: "#FDA29B",
  dangerSubtle: "#3B1411",
  dangerSolid: "#B42318",
  info: "#9DB0E0",
  infoSubtle: "#1B2750",
  overlay: "rgba(12, 16, 32, 0.6)",
  scrim: "rgba(0, 0, 0, 0.6)",
  avatar: "#F4F6FA",
  onAvatar: "#161C2E",
  onTone: "#0C1020",
};

const ThemeContext = createContext(null);

/** Light or dark as the phone has it, and again whenever the phone changes it. */
export function ThemeProvider({ children }) {
  const isDark = useColorScheme() === "dark";
  const value = useMemo(() => ({ dark: isDark, c: isDark ? dark : light }), [isDark]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => useContext(ThemeContext);

/** Builds a screen's styles from the current colours. */
export function useStyles(build) {
  const { c } = useTheme();
  return useMemo(() => StyleSheet.create(build(c)), [c, build]);
}
