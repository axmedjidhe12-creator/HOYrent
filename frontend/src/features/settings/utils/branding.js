import {
  COLOR_TOKENS,
  DEFAULT_BRANDING,
  FONT_FAMILIES,
  FONT_SIZE_OPTIONS,
} from "./brandingDefaults";

/* eslint-disable brand/no-raw-colors -- shades of a colour the client chose, mixed at runtime */
/** Tokens that follow a customised colour. */
const derivedTokens = (colors) => ({
  "--popover": colors.card ?? colors.background,
  "--popover-foreground": colors.cardForeground ?? colors.foreground,
  "--primary-hover": colors.primary && `color-mix(in oklab, ${colors.primary} 88%, black)`,
  "--primary-active": colors.primary && `color-mix(in oklab, ${colors.primary} 80%, black)`,
  "--secondary-hover": colors.secondary && `color-mix(in oklab, ${colors.secondary} 88%, ${colors.secondaryForeground ?? "white"})`,
  "--secondary-active": colors.secondary && `color-mix(in oklab, ${colors.secondary} 88%, black)`,
  "--accent-text": colors.primary,
  "--accent-text-large": colors.primary,
  "--accent-subtle": colors.primary && `color-mix(in oklab, ${colors.primary} 12%, transparent)`,
  "--muted-surface": colors.muted,
  "--foreground-muted": colors.mutedForeground,
  "--border-input": colors.input,
  "--danger": colors.destructive,
  "--danger-solid": colors.destructive,
  "--danger-solid-hover": colors.destructive && `color-mix(in oklab, ${colors.destructive} 88%, black)`,
  "--danger-solid-active": colors.destructive && `color-mix(in oklab, ${colors.destructive} 76%, black)`,
  "--sidebar": colors.background,
  "--sidebar-accent": colors.muted,
  "--sidebar-accent-foreground": colors.foreground,
});
/* eslint-enable brand/no-raw-colors */

/** Only the colours the client changed; the rest stay with tokens.css. */
function customisedColors(colors, mode) {
  const defaults = DEFAULT_BRANDING.colors[mode];
  return Object.fromEntries(
    Object.entries(colors).filter(
      ([key, value]) => value && COLOR_TOKENS[key] && value.toLowerCase() !== defaults[key].toLowerCase()
    )
  );
}

function setTokens(root, tokens) {
  Object.entries(tokens).forEach(([cssVar, value]) => {
    if (value) root.style.setProperty(cssVar, value);
    else root.style.removeProperty(cssVar);
  });
}

export function applyBranding(branding, theme = "light") {
  const root = document.documentElement;
  const mode = theme === "dark" ? "dark" : "light";
  const colors = customisedColors(branding.colors[mode], mode);

  root.dataset.brandControlSize = branding.controlSize;
  root.style.setProperty("--radius", `${branding.radius}rem`);
  root.style.setProperty(
    "--font-sans",
    FONT_FAMILIES[branding.fontFamily] ?? FONT_FAMILIES.inter
  );
  root.style.fontSize =
    FONT_SIZE_OPTIONS[branding.fontSize] ?? FONT_SIZE_OPTIONS.base;

  setTokens(root, derivedTokens(colors));
  setTokens(
    root,
    Object.fromEntries(Object.entries(COLOR_TOKENS).map(([key, cssVar]) => [cssVar, colors[key]]))
  );

  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", branding.colors[mode].background);
}

export function clearBrandingStyles() {
  const root = document.documentElement;

  delete root.dataset.brandControlSize;
  root.style.removeProperty("--radius");
  root.style.removeProperty("--font-sans");
  root.style.fontSize = "";

  [...Object.values(COLOR_TOKENS), ...Object.keys(derivedTokens({}))].forEach((cssVar) => {
    root.style.removeProperty(cssVar);
  });
}

export function resetBrandingOnDom(theme = "light") {
  clearBrandingStyles();
  applyBranding(DEFAULT_BRANDING, theme);
}
