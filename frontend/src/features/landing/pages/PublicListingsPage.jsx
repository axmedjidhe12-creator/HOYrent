import { useMemo } from "react";
import { plural } from "@/lib/plural";
import { useSearchParams } from "react-router-dom";
import { BrandLogo } from "@/components/common/BrandLogo";

import { Spinner } from "@/components/ui/spinner";
import { ErrorAlert } from "@/components/error-alert";
import LandingLayout from "../components/LandingLayout";
import { PropertyCard } from "../components/PropertyCard";
import { PropertySearchBar } from "../components/PropertySearchBar";
import { PRICE_RANGES } from "../utils/searchOptions";
import { useGetPublicPropertiesQuery } from "../api/publicPropertiesApiSlice";

function priceRangeFromParams(min, max) {
  const match = PRICE_RANGES.find(
    (range) => range.min === (min || "") && range.max === (max || "")
  );
  return match?.value || "any";
}

export default function PublicListingsPage() {
  const [searchParams] = useSearchParams();

  const filters = useMemo(() => {
    const params = {};
    const city = searchParams.get("city");
    const propertyType = searchParams.get("property_type");
    const minPrice = searchParams.get("min_price");
    const maxPrice = searchParams.get("max_price");
    if (city) params.city = city;
    if (propertyType) params.property_type = propertyType;
    if (minPrice) params.min_price = minPrice;
    if (maxPrice) params.max_price = maxPrice;
    return params;
  }, [searchParams]);

  const initialValues = {
    city: searchParams.get("city") || "",
    property_type: searchParams.get("property_type") || "any",
    priceRange: priceRangeFromParams(
      searchParams.get("min_price"),
      searchParams.get("max_price")
    ),
  };

  const { data, isLoading, isError } = useGetPublicPropertiesQuery(filters);
  const properties = Array.isArray(data) ? data : [];
  const hasFilters = Object.keys(filters).length > 0;

  return (
    <LandingLayout>
      <section className="border-b bg-linear-to-b from-background-subtle to-background">
        <div className="mx-auto max-w-page px-4 py-10 sm:px-6">
          <h1 className="text-h1">Verified Listings</h1>
          <p className="mt-1 text-muted-foreground">
            Browse inspected, fraud-free rental homes.
          </p>
          <PropertySearchBar className="mt-6 max-w-3xl" initialValues={initialValues} />
        </div>
      </section>

      <section className="mx-auto w-full max-w-page px-4 py-10 sm:px-6">
        {isError || data?.error ? (
          <ErrorAlert
            title="Failed to load listings"
            description={data?.message || "Please try again later."}
          />
        ) : isLoading ? (
          <div className="flex h-48 items-center justify-center">
            <Spinner />
          </div>
        ) : properties.length ? (
          <>
            <p className="mb-6 text-sm text-muted-foreground">
              {plural(properties.length, "verified property", "verified properties")}
              {hasFilters ? " matching your search" : ""}.
            </p>
            <div className="grid enter-stagger grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {properties.map((property) => (
                <PropertyCard key={property.id} property={property} />
              ))}
            </div>
          </>
        ) : (
          <div className="flex h-64 flex-col items-center justify-center gap-3 rounded-lg border text-center text-muted-foreground">
            <BrandLogo className="h-12! w-auto!" />
            <div>
              <p className="font-medium text-foreground">No properties found</p>
              <p className="text-sm">
                {hasFilters
                  ? "Try adjusting your search filters."
                  : "Check back soon for new verified listings."}
              </p>
            </div>
          </div>
        )}
      </section>
    </LandingLayout>
  );
}
