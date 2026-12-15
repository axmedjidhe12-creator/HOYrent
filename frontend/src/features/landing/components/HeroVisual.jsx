import { ListingImage } from "@/components/common/ListingImage";
import {
  getPropertyImageSrc,
  normalizePropertyImages,
} from "@/features/properties/components/PropertyImagesField";

const coverOf = (property) => getPropertyImageSrc(normalizePropertyImages(property.images)[0]);

/**
 * A photograph of a listed home on a navy-tinted frame. Without one the frame shows
 * the house-and-key mark. The last listing is used: the first ones appear just below.
 */
export function HeroVisual({ properties, isLoading }) {
  const property = properties.findLast(coverOf);
  const place = [property?.title, property?.city].filter(Boolean).join(", ");

  return (
    <figure className="hidden enter-rise rounded-xl border bg-image-fallback p-3 sm:block">
      <div className="relative aspect-video overflow-hidden rounded-lg lg:aspect-4/3">
        {isLoading ? null : (
          <ListingImage src={property && coverOf(property)} title={place || "House and key"} />
        )}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 hidden bg-scrim/8 dark:block"
        />
      </div>
      {place ? <figcaption className="px-1 pt-3 text-sm text-muted-foreground">{place}</figcaption> : null}
    </figure>
  );
}
