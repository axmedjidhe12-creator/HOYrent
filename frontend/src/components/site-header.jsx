import { ModeToggle } from "@/components/mode-toggle";
import { NotificationBell } from "@/features/notifications/components/NotificationBell";
import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";

export function SiteHeader({ title = "Dashboard" }) {
  return (
    <header
      className="flex h-(--header-height) shrink-0 items-center gap-2 border-b border-border bg-card text-foreground transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-(--header-height)">
      <div className="flex w-full items-center gap-1 px-4 lg:gap-2 lg:px-6">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mx-2 h-4 data-vertical:self-auto" />
        <h1 className="font-heading text-base font-semibold">{title}</h1>
        <div className="ml-auto flex items-center gap-2">
          <NotificationBell />
          <ModeToggle />
        </div>
      </div>
    </header>
  );
}
