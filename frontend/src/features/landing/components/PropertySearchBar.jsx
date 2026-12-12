import * as React from "react";
import { useNavigate } from "react-router-dom";
import { SearchIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export const PROPERTY_TYPES = [
  "Apartment",
  "House",
  "Villa",
  "Studio",
  "Room",
  "Other",
];

export const PRICE_RANGES = [
  { label: "Any price", value: "any", min: "", max: "" },
  { label: "Under 5,000", value: "0-5000", min: "", max: "5000" },
  { label: "5,000 - 15,000", value: "5000-15000", min: "5000", max: "15000" },
  { label: "15,000 - 30,000", value: "15000-30000", min: "15000", max: "30000" },
  { label: "30,000+", value: "30000-", min: "30000", max: "" },
];

/**
 * Landing hero search. On submit, navigates to /listings with query params
 * so the public listings page can read and apply the same filters.
 */
export function PropertySearchBar({ initialValues = {}, className }) {
  const navigate = useNavigate();
  const [location, setLocation] = React.useState(initialValues.city || "");
  const [priceRange, setPriceRange] = React.useState(
    initialValues.priceRange || "any"
  );
  const [propertyType, setPropertyType] = React.useState(
    initialValues.property_type || "any"
  );

  const handleSubmit = (event) => {
    event.preventDefault();
    const params = new URLSearchParams();
    if (location.trim()) params.set("city", location.trim());
    if (propertyType && propertyType !== "any") {
      params.set("property_type", propertyType);
    }
    const range = PRICE_RANGES.find((r) => r.value === priceRange);
    if (range?.min) params.set("min_price", range.min);
    if (range?.max) params.set("max_price", range.max);

    const query = params.toString();
    navigate(query ? `/listings?${query}` : "/listings");
  };

  return (
    <form
      onSubmit={handleSubmit}
      className={
        "flex flex-col gap-3 rounded-xl border bg-card p-3 shadow-lg sm:flex-row sm:items-center " +
        (className || "")
      }
    >
      <div className="relative flex-1">
        <MapInput value={location} onChange={setLocation} />
      </div>

      <Select value={priceRange} onValueChange={setPriceRange}>
        <SelectTrigger className="w-full sm:w-44">
          <SelectValue placeholder="Price Range">
            {PRICE_RANGES.find((r) => r.value === priceRange)?.label}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          {PRICE_RANGES.map((range) => (
            <SelectItem key={range.value} value={range.value}>
              {range.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select value={propertyType} onValueChange={setPropertyType}>
        <SelectTrigger className="w-full sm:w-44">
          <SelectValue placeholder="Property Type">
            {propertyType === "any" ? "Property Type" : propertyType}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="any">All types</SelectItem>
          {PROPERTY_TYPES.map((type) => (
            <SelectItem key={type} value={type}>
              {type}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Button type="submit" variant="brand" className="w-full sm:w-auto">
        <SearchIcon />
        Find My Home
      </Button>
    </form>
  );
}

function MapInput({ value, onChange }) {
  return (
    <Input
      value={value}
      onChange={(event) => onChange(event.target.value)}
      placeholder="Location (city or area)"
      className="w-full"
    />
  );
}
