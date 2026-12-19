import { Provider } from "react-redux";
import { BrowserRouter } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/components/theme-provider";
import BrandingProvider from "@/features/settings/components/BrandingProvider";
import BrandingBootstrap from "@/features/settings/components/BrandingBootstrap";
import { store } from "./store";
import AppRouter from "./AppRouter";
import ErrorBoundary from "@/features/common/components/ErrorBoundary";
import { useLanguage } from "@/i18n/language";
import SessionRefresh from "@/features/auth/components/SessionRefresh";

export default function AppProviders() {
  const language = useLanguage();

  return (
    <Provider store={store}>
      <ThemeProvider>
        <BrandingProvider>
          <BrowserRouter>
            <ErrorBoundary>
              <TooltipProvider>
                <BrandingBootstrap />
                <SessionRefresh>
                  {/* Starting the pages again redraws every text in the new language. */}
                  <AppRouter key={language} />
                </SessionRefresh>
                <ConfirmDialog />
                <Toaster closeButton position="top-right" />
              </TooltipProvider>
            </ErrorBoundary>
          </BrowserRouter>
        </BrandingProvider>
      </ThemeProvider>
    </Provider>
  );
}
