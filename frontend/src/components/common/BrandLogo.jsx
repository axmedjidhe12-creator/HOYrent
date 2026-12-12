import { useBranding } from "@/hooks/useBranding";
import { cn } from "@/lib/utils";

const NAVY = "#1E3A5F";
const ORANGE = "#F07C22";

/**
 * The HOOYrent mark: roofline with chimney and an orange keyhole.
 * `tone="light"` draws the roof in white for navy/dark backgrounds.
 */
export function BrandMark({ className, tone = "default" }) {
  const roof = tone === "light" ? "#FFFFFF" : "currentColor";
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
      className={cn("shrink-0", tone === "default" && "text-[#1E3A5F] dark:text-white", className)}
    >
      <path d="M5 17L18 6L31 17" stroke={roof} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M24 11V7H27.5V14" stroke={roof} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="18" cy="19" r="3.4" fill={ORANGE} />
      <path d="M16.2 21.8L15.1 28.5H20.9L19.8 21.8H16.2Z" fill={ORANGE} />
    </svg>
  );
}

/**
 * Square app icon. Renders the tenant's uploaded logo if branding has one,
 * otherwise the HOOYrent mark on a navy tile.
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

  return (
    <div
      className={cn(
        "flex size-7 shrink-0 items-center justify-center rounded-md",
        className
      )}
      style={{ backgroundColor: NAVY }}
      aria-hidden="true"
    >
      <BrandMark tone="light" className="size-[78%]" />
    </div>
  );
}

/** Splits "HOOYrent" into ["HOOY", "rent"] so the suffix can be orange. */
function splitName(name) {
  const match = /^(.*?)(rent)$/i.exec(name || "");
  return match && match[1] ? [match[1], match[2]] : [name || "", ""];
}

/**
 * Full logo lockup: mark + two-tone wordmark + orange underline.
 * Use `inverted` on navy backgrounds (footer, auth side panel).
 * Falls back to the uploaded logo image when branding sets one.
 */
export function BrandWordmark({ className, inverted = false }) {
  const { appName, logoUrl } = useBranding();
  const [head, tail] = splitName(appName);

  if (logoUrl) {
    return (
      <span className={cn("inline-flex items-center gap-2", className)}>
        <img src={logoUrl} alt={appName || "Logo"} className="h-8 w-auto object-contain" />
        <span className={cn("font-heading text-lg font-bold", inverted ? "text-white" : "text-foreground")}>
          {appName}
        </span>
      </span>
    );
  }

  return (
    <span className={cn("inline-flex items-center gap-1.5", className)} aria-label={appName}>
      <BrandMark tone={inverted ? "light" : "default"} className="size-9" />
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            "font-heading text-xl font-bold tracking-tight",
            inverted ? "text-white" : "text-[#1E3A5F] dark:text-white"
          )}
        >
          {head}
          {tail ? <span style={{ color: ORANGE }}>{tail}</span> : null}
        </span>
        <span className="mt-1 h-[3px] w-full rounded-full" style={{ backgroundColor: ORANGE }} />
      </span>
    </span>
  );
}

/** Navy shield with an orange check, used on verified landlords and properties. */
export function VerifiedBadge({ className, label = "Verified" }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold leading-none text-white shadow-sm",
        className
      )}
      style={{ backgroundColor: NAVY }}
    >
      <svg width="12" height="14" viewBox="0 0 18 20" fill="none" aria-hidden="true">
        <path d="M9 1L2 4V9.5C2 14.1 5 18.2 9 19.5C13 18.2 16 14.1 16 9.5V4L9 1Z" fill={NAVY} stroke="#FFFFFF" strokeWidth="1.3" />
        <path d="M6.2 10.2L8.1 12.1L12.2 7.8" stroke={ORANGE} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      {label}
    </span>
  );
}
