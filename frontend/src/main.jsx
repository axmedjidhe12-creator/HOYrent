import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import AppProviders from "./app/AppProviders";
import { DEFAULT_BRANDING } from "@/features/settings/utils/brandingDefaults";
import { applyBranding } from "@/features/settings/utils/branding";

// The script in index.html has already put the theme class on <html>.
const initialTheme = document.documentElement.classList.contains("dark")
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
