import { Link } from "react-router-dom";
import {
  BedDoubleIcon,
  BathIcon,
  RulerIcon,
  MapPinIcon,
  CheckCircle2Icon,
  ImageIcon,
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
    <Card className="overflow-hidden pt-0 transition-all hover:shadow-md hover:ring-1 hover:ring-primary/20">
      <Link to={`/listings/${property.id}`} className="block">
        <div className="relative aspect-4/3 w-full overflow-hidden bg-muted">
          {cover ? (
            <img
              src={cover}
              alt={property.title}
              className="size-full object-cover transition-transform duration-300 hover:scale-105"
              loading="lazy"
            />
          ) : (
            <div className="flex size-full items-center justify-center text-muted-foreground">
              <ImageIcon className="size-8" />
            </div>
          )}
          {property.is_verified ? (
            <Badge className="absolute left-3 top-3 gap-1 bg-primary text-primary-foreground shadow-sm">
              <CheckCircle2Icon className="size-3.5" />
              Verified
            </Badge>
          ) : null}
          {property.status === "rented" ? (
            <Badge
              variant="secondary"
              className="absolute right-3 top-3 shadow-sm"
            >
              Rented
            </Badge>
          ) : null}
        </div>
      </Link>

      <CardContent className="flex flex-col gap-2">
        <div className="flex items-start justify-between gap-2">
          <Link
            to={`/listings/${property.id}`}
            className="line-clamp-1 font-semibold hover:text-primary"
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

        <p className="text-lg font-semibold text-primary">
          {formatPrice(property.price, property.currency)}
          <span className="text-sm font-normal text-muted-foreground">
            {" "}
            / mo
          </span>
        </p>

        <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            <BedDoubleIcon className="size-3.5" />
            {property.bedrooms ?? 0} Beds
          </span>
          <span className="flex items-center gap-1">
            <BathIcon className="size-3.5" />
            {property.bathrooms ?? 0} Baths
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
