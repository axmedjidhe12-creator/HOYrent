import { DARK_TOKENS, LIGHT_TOKENS } from "@/styles/tokens";

export const FONT_FAMILIES = {
  inter: '"Inter Variable", "Noto Sans Ethiopic Variable", system-ui, sans-serif',
  geist: '"Geist Variable", "Noto Sans Ethiopic Variable", sans-serif',
  system: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", "Noto Sans Ethiopic Variable", sans-serif',
  serif: 'ui-serif, Georgia, Cambria, "Times New Roman", "Noto Sans Ethiopic Variable", serif',
};

export const FONT_SIZE_OPTIONS = {
  xs: "0.75rem",
  sm: "0.875rem",
  base: "1rem",
  lg: "1.125rem",
};

export const CONTROL_SIZE_OPTIONS = ["sm", "default", "lg"];

export const RADIUS_OPTIONS = [
  { label: "None", value: 0 },
  { label: "Small", value: 0.375 },
  { label: "Medium", value: 0.5 },
  { label: "Large", value: 0.625 },
  { label: "Default", value: 0.75 },
  { label: "Extra large", value: 1 },
];

export const COLOR_FIELDS = [
  { key: "primary", label: "Primary" },
  { key: "primaryForeground", label: "Primary text" },
  { key: "secondary", label: "Secondary" },
  { key: "secondaryForeground", label: "Secondary text" },
  { key: "accent", label: "Accent" },
  { key: "accentForeground", label: "Accent text" },
  { key: "background", label: "Background" },
  { key: "foreground", label: "Foreground" },
  { key: "muted", label: "Muted" },
  { key: "mutedForeground", label: "Muted text" },
  { key: "destructive", label: "Destructive" },
  { key: "border", label: "Border" },
  { key: "input", label: "Input" },
  { key: "ring", label: "Focus ring" },
  { key: "card", label: "Card" },
  { key: "cardForeground", label: "Card text" },
];

/** Branding field → the design token it overrides. */
export const COLOR_TOKENS = {
  primary: "--primary",
  primaryForeground: "--primary-foreground",
  secondary: "--secondary",
  secondaryForeground: "--secondary-foreground",
  accent: "--accent",
  accentForeground: "--accent-foreground",
  background: "--background",
  foreground: "--foreground",
  muted: "--muted",
  mutedForeground: "--muted-foreground",
  destructive: "--destructive",
  border: "--border",
  input: "--input",
  ring: "--ring",
  card: "--card",
  cardForeground: "--card-foreground",
};

const defaultColors = (tokens) =>
  Object.fromEntries(COLOR_FIELDS.map(({ key }) => [key, tokens[COLOR_TOKENS[key]]]));

export const DEFAULT_BRANDING = {
  appName: "HooyRent",
  tagline: "SaaS template and dashboard",
  logoUrl: "",
  fontFamily: "inter",
  fontSize: "base",
  controlSize: "default",
  radius: 0.75,
  colors: {
    light: defaultColors(LIGHT_TOKENS),
    dark: defaultColors(DARK_TOKENS),
  },
};
