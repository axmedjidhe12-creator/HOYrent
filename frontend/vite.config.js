import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import fs from "fs";
import path from "path";

/**
 * Gives index.html the public address of the site (VITE_SITE_URL) for its share image:
 * most sites only show a share image with a full address.
 */
function siteUrl() {
  let url = "";

  return {
    name: "site-url",
    configResolved({ mode, envDir }) {
      url = (loadEnv(mode, envDir).VITE_SITE_URL || "").replace(/\/$/, "");
    },
    transformIndexHtml: {
      order: "pre",
      handler: (html) => html.replaceAll("__SITE_URL__", url),
    },
  };
}

/** Gives index.html the page backgrounds from tokens.css, for its pre-paint theme script. */
function themeBackgrounds() {
  const background = (css, selector) =>
    css.slice(css.search(selector)).match(/--background:\s*([^;]+);/)[1];

  return {
    name: "theme-backgrounds",
    transformIndexHtml: {
      order: "pre",
      handler(html) {
        const css = fs.readFileSync(new URL("./src/styles/tokens.css", import.meta.url), "utf8");
        return html
          .replaceAll("__LIGHT_BACKGROUND__", background(css, /^:root\b/m))
          .replaceAll("__DARK_BACKGROUND__", background(css, /^\.dark\b/m));
      },
    },
  };
}

/**
 * The React plugin pre-bundles the JSX runtime it is given. Ours is part of the app:
 * a pre-bundled copy would not know the chosen language.
 */
function keepJsxRuntimeInApp() {
  return {
    name: "keep-jsx-runtime-in-app",
    enforce: "post",
    configResolved(config) {
      const all = [config, ...Object.values(config.environments ?? {})];
      for (const { optimizeDeps } of all) {
        if (!optimizeDeps?.include) continue;
        optimizeDeps.include = optimizeDeps.include.filter((id) => !id.startsWith("@/i18n/"));
      }
    },
  };
}

export default defineConfig({
  plugins: [
    react({ jsxImportSource: "@/i18n" }),
    tailwindcss(),
    themeBackgrounds(),
    siteUrl(),
    keepJsxRuntimeInApp(),
  ],
  optimizeDeps: { include: ["react/jsx-runtime", "react/jsx-dev-runtime"] },
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "./src"),
    },
  },
});