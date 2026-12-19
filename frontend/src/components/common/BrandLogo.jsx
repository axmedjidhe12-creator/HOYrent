import { useBranding } from "@/hooks/useBranding";
import { DOOR_PATH, MARK_PATH, splitBrandName } from "@/lib/logoMark";
import { cn } from "@/lib/utils";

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
  const parts = splitBrandName(appName);

  if (!parts) return <span translate="no" className={className}>{appName}</span>;

  return (
    <span className={cn("font-bold tracking-tight", className)}>
      <span translate="no" className="text-brand-navy">{parts[0]}</span>
      <span translate="no" className="text-brand-orange">{parts[1]}</span>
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
