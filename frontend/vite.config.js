import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import crypto from "crypto";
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
 * A Content Security Policy in the built index.html: the browser runs only this site's own scripts
 * (and the theme script above, by its hash) and talks only to this site and the API, so a script
 * slipped into a page cannot load more code or send data elsewhere. Only for `vite build`: the
 * dev server needs inline scripts and a websocket of its own. Photos may come from the API or
 * from file storage on another https address, so images allow any https address.
 * frame-ancestors and HSTS cannot be set here; the web server sends those once the site is hosted.
 */
function contentSecurityPolicy() {
  let api = "";

  return {
    name: "content-security-policy",
    apply: "build",
    configResolved({ mode, envDir }) {
      api = new URL(loadEnv(mode, envDir).VITE_API_URL || "http://localhost:5000").origin;
    },
    transformIndexHtml: {
      order: "post",
      handler(html) {
        const inline = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].map(
          // Browsers read CRLF line ends as LF before they hash, so hash it that way too.
          ([, code]) => `'sha256-${crypto.createHash("sha256").update(code.replace(/\r\n?/g, "\n")).digest("base64")}'`
        );
        const policy = [
          "default-src 'self'",
          `script-src 'self' ${inline.join(" ")}`.trim(),
          "style-src 'self' 'unsafe-inline'",
          `img-src 'self' data: blob: https: ${api}`,
          "font-src 'self' data:",
          `connect-src 'self' ${api}`,
          "frame-src 'none'",
          "object-src 'none'",
          "base-uri 'self'",
          "form-action 'self'",
        ].join("; ");
        return {
          html,
          tags: [{ tag: "meta", attrs: { "http-equiv": "Content-Security-Policy", content: policy }, injectTo: "head-prepend" }],
        };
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
    contentSecurityPolicy(),
  ],
  optimizeDeps: { include: ["react/jsx-runtime", "react/jsx-dev-runtime"] },
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "./src"),
    },
  },
});