import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * Reusable page container to handle layout consistency.
 * - 'full': Takes max available space (good for tables)
 * - 'narrow': Centered with max-width (good for forms/details)
 */
export function PageContainer({
  children,
  className,
  variant = "narrow",
}) {
  const variants = {
    full: "w-full",
    narrow: "mx-auto w-full max-w-page",
  };

  return (
    <div className={cn("flex enter-fade flex-col gap-6", variants[variant], className)}>
      {children}
    </div>
  );
}
