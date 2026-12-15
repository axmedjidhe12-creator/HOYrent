import { useState } from "react";

import { BrandLogo } from "@/components/common/BrandLogo";
import { cn } from "@/lib/utils";

/**
 * A listing photograph. Without a photograph, or when it fails to load, the same
 * space shows a panel with the HooyRent mark, named after the listing.
 */
export function ListingImage({ src, title, alt = title, className, ...props }) {
  // Remembering which address failed lets a new src try again by itself.
  const [failedSrc, setFailedSrc] = useState(null);

  if (!src || failedSrc === src) {
    return (
      <span
        role="img"
        aria-label={alt}
        data-slot="listing-image-fallback"
        className={cn("flex size-full items-center justify-center bg-image-fallback", className)}
      >
        <BrandLogo className="h-2/5! max-h-24 w-auto!" alt="" />
      </span>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      onError={() => setFailedSrc(src)}
      className={cn("size-full object-cover", className)}
      {...props}
    />
  );
}
