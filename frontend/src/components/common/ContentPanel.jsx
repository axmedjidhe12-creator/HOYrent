import { cn } from "@/lib/utils";

/**
 * Bordered content panel matching the DataTable / UsersPage layout pattern.
 * Uses inherited background with a muted header strip — no forced card surface.
 */
export function ContentPanel({
  title,
  description,
  children,
  className,
  bodyClassName,
  headerClassName,
}) {
  return (
    <div className={cn("overflow-hidden rounded-lg border", className)}>
      {title ? (
        <div
          className={cn(
            "border-b bg-muted/50 px-4 py-3",
            headerClassName
          )}
        >
          <h3 className="text-sm font-semibold">{title}</h3>
          {description ? (
            <p className="text-xs text-muted-foreground">{description}</p>
          ) : null}
        </div>
      ) : null}
      <div className={cn("p-4", bodyClassName)}>{children}</div>
    </div>
  );
}
