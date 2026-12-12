import { useEffect } from "react";
import { useSelector } from "react-redux";
import { useTheme } from "next-themes";
import { applyBranding } from "../utils/branding";
import { selectBranding } from "../store/brandingSlice";

export default function BrandingProvider({ children }) {
  const branding = useSelector(selectBranding);
  const { resolvedTheme } = useTheme();

  useEffect(() => {
    applyBranding(branding, resolvedTheme ?? "light");
  }, [branding, resolvedTheme]);

  return children;
}
