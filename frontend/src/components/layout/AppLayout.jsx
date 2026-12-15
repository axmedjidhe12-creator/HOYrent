import { Outlet, useLocation } from "react-router-dom";
import { AppSidebar } from "@/components/app-sidebar";
import { SiteHeader } from "@/components/site-header";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { useNavigation } from "@/config/navigation";
import { useAppName } from "@/hooks/useBranding";

function usePageTitle() {
  const location = useLocation();
  const { navigation } = useNavigation();
  const appName = useAppName();
  const allItems = navigation.flatMap((section) => section.items);
  const match = allItems.find((item) => item.path === location.pathname);
  return match?.title ?? appName;
}

export default function AppLayout() {
  const title = usePageTitle();

  return (
    <SidebarProvider
      style={{
        "--sidebar-width": "calc(var(--spacing) * 64)",
        "--header-height": "calc(var(--spacing) * 12)",
      }}
    >
      <AppSidebar variant="inset" />
      <SidebarInset>
        <SiteHeader title={title} />
        <main className="flex flex-1 flex-col gap-4 bg-background p-4 text-sm text-foreground md:gap-6 md:p-6">
          <Outlet />
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
