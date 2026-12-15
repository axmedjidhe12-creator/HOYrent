import { useBranding } from "@/hooks/useBranding";
import { cn } from "@/lib/utils";

// House-and-key mark of the HooyRent logo (viewBox 103 x 166).
const MARK_PATH = [
  // roof with its eaves
  "M0 45 L51.5 0 L103 45 L96.95 51.9 L51.5 12.2 L6.05 51.9 Z",
  // chimney
  "M74 9 H88 V34 L74 22 Z",
  // walls
  "M14 40 H23 V80 H14 Z",
  "M80 40 H89 V80 H80 Z",
  // floor
  "M14 75 H89 V80 Q89 87 82 87 H21 Q14 87 14 80 Z",
  // key blade with its teeth
  "M38 84 H65 V106 L59 110 V115 L65 119 V128 L61 131 V135 L65 139 V151 L54 165 L52 165 V93 H46 V160 L38 152 Z",
].join(" ");
const DOOR_PATH = "M41.5 73 V58 A10 10 0 0 1 61.5 58 V73 Z";

function HooyRentMark({ className }) {
  return (
    <svg
      viewBox="0 0 103 166"
      className={cn("h-7 w-auto shrink-0 text-brand-navy", className)}
      aria-hidden="true"
    >
      <path fill="currentColor" d={MARK_PATH} />
      <path className="fill-brand-orange" d={DOOR_PATH} />
    </svg>
  );
}

/**
 * Renders the tenant's custom logo image if configured in branding,
 * or the HooyRent house-and-key mark.
 */
export function BrandLogo({ className, alt }) {
  const { appName, logoUrl } = useBranding();

  if (logoUrl) {
    return (
      <img
        src={logoUrl}
        alt={alt || appName || "Logo"}
        className={cn("size-7 shrink-0 rounded-md object-contain", className)}
      />
    );
  }

  return <HooyRentMark className={className} />;
}

/**
 * The app name. "HooyRent" is drawn like the logo: "Hooy" dark, "Rent" orange.
 * Any other name a tenant sets in branding is shown as plain text.
 */
export function BrandName({ className }) {
  const { appName } = useBranding();
  const parts = /^(hooy)\s*(rent)$/i.exec(appName?.trim() ?? "");

  if (!parts) return <span className={className}>{appName}</span>;

  return (
    <span className={cn("font-bold tracking-tight", className)}>
      <span className="text-brand-navy">{parts[1]}</span>
      <span className="text-brand-orange">{parts[2]}</span>
    </span>
  );
}

/**
 * The full logo: mark and name. Its colours come from the brand tokens, so it is
 * navy and orange in light mode and reversed to white and orange in dark mode.
 */
export function BrandLockup({ className, markClassName, nameClassName }) {
  return (
    <span className={cn("flex items-center gap-2", className)}>
      <BrandLogo className={markClassName} />
      <BrandName className={nameClassName} />
    </span>
  );
}
