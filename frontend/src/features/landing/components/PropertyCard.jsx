import { Link } from "react-router-dom";
import { plural } from "@/lib/plural";
import { ListingImage } from "@/components/common/ListingImage";
import { VerifiedBadge } from "@/components/common/VerifiedBadge";
import { StatusBadge } from "@/components/common/StatusBadge";
import {
  BedDoubleIcon,
  BathIcon,
  RulerIcon,
  MapPinIcon,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { getPropertyImageSrc, normalizePropertyImages } from "@/features/properties/components/PropertyImagesField";

function formatPrice(price, currency) {
  if (price == null) return "Price on request";
  const amount = Number(price).toLocaleString();
  return `${amount} ${currency || "ETB"}`;
}

export function PropertyCard({ property }) {
  const images = normalizePropertyImages(property.images);
  const cover = getPropertyImageSrc(images[0]);
  const location = [property.address, property.city, property.country].filter(Boolean).join(", ");

  return (
    <Card className="overflow-hidden pt-0 transition duration-200 ease-out hover:-translate-y-1 hover:shadow-md [&_img]:transition-transform [&_img]:duration-300 hover:[&_img]:scale-105 dark:hover:border-border-strong dark:hover:shadow-none">
      <Link to={`/listings/${property.id}`} className="block">
        <div className="relative aspect-4/3 w-full overflow-hidden bg-muted">
          <ListingImage src={cover} title={property.title} loading="lazy" />
          {property.is_verified ? (
            <VerifiedBadge className="absolute top-3 left-3" />
          ) : null}
          {property.status === "rented" ? (
            <StatusBadge status="rented" className="absolute top-3 right-3" />
          ) : null}
        </div>
      </Link>

      <CardContent className="flex flex-col gap-2">
        <div className="flex items-start justify-between gap-2">
          <Link
            to={`/listings/${property.id}`}
            className="line-clamp-1 font-semibold hover:text-accent-text"
          >
            {property.title}
          </Link>
          <Badge variant="outline" className="shrink-0">
            {property.property_type || "Home"}
          </Badge>
        </div>

        <p className="flex items-center gap-1 text-sm text-muted-foreground" title={location}>
          <MapPinIcon className="size-3.5 shrink-0" />
          <span className="truncate">{location || "Location not set"}</span>
        </p>

        <p className="text-price text-foreground tabular-nums">
          {formatPrice(property.price, property.currency)}
          <span className="text-sm font-normal text-muted-foreground">
            {" "}
            / mo
          </span>
        </p>

        <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            <BedDoubleIcon className="size-3.5" />
            {plural(property.bedrooms, "Bed")}
          </span>
          <span className="flex items-center gap-1">
            <BathIcon className="size-3.5" />
            {plural(property.bathrooms, "Bath")}
          </span>
          {property.area_sqm ? (
            <span className="flex items-center gap-1">
              <RulerIcon className="size-3.5" />
              {property.area_sqm} sqm
            </span>
          ) : null}
        </div>
      </CardContent>

      <CardFooter>
        <Button
          size="lg"
          className="w-full"
          nativeButton={false}
          render={<Link to={`/listings/${property.id}`} />}
        >
          View Details &amp; Join Queue
        </Button>
      </CardFooter>
    </Card>
  );
}
