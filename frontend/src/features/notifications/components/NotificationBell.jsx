import { useNavigate } from "react-router-dom";
import { BellIcon, CheckCheckIcon, XIcon } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import {
  useGetNotificationsQuery,
  useGetUnreadNotificationCountQuery,
  useMarkNotificationsSeenMutation,
  useDeleteNotificationMutation,
} from "@/features/notifications/api/notificationsApiSlice";

function formatTime(value) {
  if (!value) return "";
  try {
    return formatDistanceToNow(new Date(value), { addSuffix: true });
  } catch {
    return "";
  }
}

export function NotificationBell() {
  const navigate = useNavigate();
  const { data: notifications = [], isLoading } = useGetNotificationsQuery(
    undefined,
    { pollingInterval: 30000, refetchOnFocus: true }
  );
  const { data: unreadData } = useGetUnreadNotificationCountQuery(undefined, {
    pollingInterval: 30000,
    refetchOnFocus: true,
  });
  const [markSeen, { isLoading: marking }] = useMarkNotificationsSeenMutation();
  const [deleteNotification] = useDeleteNotificationMutation();

  const unreadCount = unreadData?.count ?? 0;
  const items = Array.isArray(notifications) ? notifications : [];

  const handleOpenChange = async (open) => {
    if (open && unreadCount > 0) {
      try {
        await markSeen({ all: true }).unwrap();
      } catch {
        // Keep list visible even if mark-read fails.
      }
    }
  };

  const handleClick = async (notification) => {
    if (!notification.seen) {
      try {
        await markSeen({ id: notification.id }).unwrap();
      } catch {
        // Ignore mark failures and still navigate.
      }
    }
    if (notification.link) {
      navigate(notification.link);
    }
  };

  return (
    <DropdownMenu onOpenChange={handleOpenChange}>
      <DropdownMenuTrigger
        render={<Button variant="outline" size="icon" className="relative" />}
      >
        <BellIcon className="size-4" />
        {unreadCount > 0 ? (
          <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-medium text-destructive-foreground">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        ) : null}
        <span className="sr-only">Notifications</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80 p-0 sm:w-96">
        <div className="flex items-center justify-between gap-2 px-3 py-2">
          <p className="text-sm font-semibold text-foreground">Notifications</p>
          {unreadCount > 0 ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-7 gap-1 px-2 text-xs"
              disabled={marking}
              onClick={(e) => {
                e.preventDefault();
                markSeen({ all: true });
              }}
            >
              <CheckCheckIcon className="size-3.5" />
              Mark all read
            </Button>
          ) : null}
        </div>
        <DropdownMenuSeparator className="my-0" />
        <ScrollArea className="h-80">
          {isLoading ? (
            <p className="px-3 py-8 text-center text-sm text-muted-foreground">
              Loading…
            </p>
          ) : items.length === 0 ? (
            <p className="px-3 py-8 text-center text-sm text-muted-foreground">
              No notifications yet.
            </p>
          ) : (
            <div className="py-1">
              {items.map((notification) => (
                <DropdownMenuItem
                  key={notification.id}
                  className={cn(
                    "flex cursor-pointer items-start gap-2 rounded-none px-3 py-2.5 whitespace-normal",
                    !notification.seen && "bg-muted/50"
                  )}
                  onClick={() => handleClick(notification)}
                >
                  <span className="flex min-w-0 flex-1 flex-col items-start gap-1">
                    <span className="text-sm leading-snug">
                      {notification.message}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {formatTime(notification.createdAt)}
                      {notification.from
                        ? ` · ${notification.from.first_name || ""} ${notification.from.last_name || ""}`.trim()
                        : ""}
                    </span>
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="-mr-1 size-7 shrink-0 text-muted-foreground"
                    aria-label="Remove notification"
                    title="Remove notification"
                    onClick={(e) => {
                      // Removes it without opening its link or closing the list.
                      e.preventDefault();
                      e.stopPropagation();
                      deleteNotification(notification.id);
                    }}
                  >
                    <XIcon className="size-3.5" />
                  </Button>
                </DropdownMenuItem>
              ))}
            </div>
          )}
        </ScrollArea>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
