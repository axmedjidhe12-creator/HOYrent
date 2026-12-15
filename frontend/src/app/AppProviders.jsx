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
import SessionRefresh from "@/features/auth/components/SessionRefresh";

export default function AppProviders() {
  return (
    <Provider store={store}>
      <ThemeProvider>
        <BrandingProvider>
          <BrowserRouter>
            <ErrorBoundary>
              <TooltipProvider>
                <BrandingBootstrap />
                <SessionRefresh>
                  <AppRouter />
                </SessionRefresh>
                <ConfirmDialog />
                <Toaster richColors closeButton position="top-right" />
              </TooltipProvider>
            </ErrorBoundary>
          </BrowserRouter>
        </BrandingProvider>
      </ThemeProvider>
    </Provider>
  );
}
