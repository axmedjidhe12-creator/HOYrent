import { cn } from "@/lib/utils";

/**
 * Bordered content panel matching the DataTable / UsersPage layout pattern.
 * A card with a subtle header strip.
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
    <div className={cn("surface-card overflow-hidden", className)}>
      {title ? (
        <div
          className={cn(
            "border-b bg-background-subtle px-4 py-3",
            headerClassName
          )}
        >
          <h3 className="text-h3">{title}</h3>
          {description ? (
            <p className="text-xs text-muted-foreground">{description}</p>
          ) : null}
        </div>
      ) : null}
      <div className={cn("p-4", bodyClassName)}>{children}</div>
    </div>
  );
}
