import { useTheme } from "next-themes";
import { Toaster as Sonner } from "sonner";
import {
  CircleCheckIcon,
  InfoIcon,
  Loader2Icon,
  OctagonXIcon,
  TriangleAlertIcon,
} from "lucide-react";

function Toaster({ ...props }) {
  const { resolvedTheme } = useTheme();

  return (
    <Sonner
      theme={resolvedTheme}
      className="toaster group"
      icons={{
        success: <CircleCheckIcon className="size-4" />,
        info: <InfoIcon className="size-4" />,
        warning: <TriangleAlertIcon className="size-4" />,
        error: <OctagonXIcon className="size-4" />,
        loading: <Loader2Icon className="size-4 animate-spin" />,
      }}
      style={{
        "--normal-bg": "var(--card)",
        "--normal-text": "var(--card-foreground)",
        "--normal-border": "var(--border)",
        "--border-radius": "var(--radius)",
      }}
      toastOptions={{
        classNames: {
          toast: "cn-toast border-l-4! shadow-lg!",
          description: "text-foreground-secondary!",
          success: "border-l-success! [&_[data-icon]]:text-success",
          warning: "border-l-warning! [&_[data-icon]]:text-warning",
          error: "border-l-danger! [&_[data-icon]]:text-danger",
          info: "border-l-info! [&_[data-icon]]:text-info",
        },
      }}
      {...props}
    />
  );
}

export { Toaster };
