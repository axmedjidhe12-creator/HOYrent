import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import AppProviders from "./app/AppProviders";
import { DEFAULT_BRANDING } from "@/features/settings/utils/brandingDefaults";
import { applyBranding } from "@/features/settings/utils/branding";

const storedTheme = localStorage.getItem("theme");
const initialTheme =
  storedTheme === "dark" ||
  (storedTheme === "system" &&
    window.matchMedia("(prefers-color-scheme: dark)").matches)
    ? "dark"
    : "light";

applyBranding(
  {
    ...DEFAULT_BRANDING,
    colors: {
      light: { ...DEFAULT_BRANDING.colors.light },
      dark: { ...DEFAULT_BRANDING.colors.dark },
    },
  },
  initialTheme
);

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <AppProviders />
  </StrictMode>
);
