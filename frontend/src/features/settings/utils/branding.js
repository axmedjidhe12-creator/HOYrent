import {
  COLOR_FIELDS,
  DEFAULT_BRANDING,
  FONT_FAMILIES,
  FONT_SIZE_OPTIONS,
} from "./brandingDefaults";

const CSS_VAR_MAP = Object.fromEntries(
  COLOR_FIELDS.map(({ key }) => [
    key,
    `--${key.replace(/([A-Z])/g, "-$1").toLowerCase()}`,
  ])
);

const DERIVED_CSS_VARS = [
  "--popover",
  "--popover-foreground",
  "--sidebar",
  "--sidebar-foreground",
  "--sidebar-primary",
  "--sidebar-primary-foreground",
  "--sidebar-accent",
  "--sidebar-accent-foreground",
  "--sidebar-border",
  "--sidebar-ring",
];

function applyDerivedTokens(root, colors) {
  const sidebar = colors.sidebar ?? colors.background;
  const sidebarText = colors.sidebarForeground ?? colors.foreground;
  const tint = (amount) =>
    `color-mix(in srgb, ${sidebarText} ${amount}%, transparent)`;

  const derived = {
    "--popover": colors.card ?? colors.background,
    "--popover-foreground": colors.cardForeground ?? colors.foreground,
    "--sidebar": sidebar,
    "--sidebar-foreground": sidebarText,
    "--sidebar-primary": colors.brand ?? colors.primary,
    "--sidebar-primary-foreground":
      colors.brandForeground ?? colors.primaryForeground,
    "--sidebar-accent": tint(10),
    "--sidebar-accent-foreground": sidebarText,
    "--sidebar-border": tint(14),
    "--sidebar-ring": colors.brand ?? colors.ring,
  };

  Object.entries(derived).forEach(([cssVar, value]) => {
    if (value) {
      root.style.setProperty(cssVar, value);
    }
  });
}

export function applyBranding(branding, theme = "light") {
  const root = document.documentElement;
  const mode = theme === "dark" ? "dark" : "light";
  const colors = branding.colors[mode];

  root.dataset.brandControlSize = branding.controlSize;
  root.style.setProperty("--radius", `${branding.radius}rem`);
  root.style.setProperty(
    "--font-sans",
    FONT_FAMILIES[branding.fontFamily] ?? FONT_FAMILIES.geist
  );
  root.style.fontSize =
    FONT_SIZE_OPTIONS[branding.fontSize] ?? FONT_SIZE_OPTIONS.sm;

  Object.entries(colors).forEach(([key, value]) => {
    const cssVar = CSS_VAR_MAP[key];
    if (cssVar && value) {
      root.style.setProperty(cssVar, value);
    }
  });

  applyDerivedTokens(root, colors);
}

export function clearBrandingStyles() {
  const root = document.documentElement;

  delete root.dataset.brandControlSize;
  root.style.removeProperty("--radius");
  root.style.removeProperty("--font-sans");
  root.style.fontSize = "";

  Object.values(CSS_VAR_MAP).forEach((cssVar) => {
    root.style.removeProperty(cssVar);
  });

  DERIVED_CSS_VARS.forEach((cssVar) => {
    root.style.removeProperty(cssVar);
  });
}

export function resetBrandingOnDom(theme = "light") {
  clearBrandingStyles();
  applyBranding(DEFAULT_BRANDING, theme);
}
