import * as React from "react";
import { useNavigate } from "react-router-dom";
import { MapPinIcon, SearchIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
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
        "flex flex-col gap-3 rounded-xl border bg-card p-3 shadow-sm sm:flex-row sm:items-end " +
        (className || "")
      }
    >
      <div className="flex flex-1 flex-col gap-2">
        <Label htmlFor="search-location">Location</Label>
        <MapInput value={location} onChange={setLocation} />
      </div>

      <div className="flex flex-col gap-2 sm:w-44">
        <Label htmlFor="search-price">Price</Label>
        <Select value={priceRange} onValueChange={setPriceRange}>
          <SelectTrigger id="search-price" className="w-full">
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
      </div>

      <div className="flex flex-col gap-2 sm:w-44">
        <Label htmlFor="search-type">Property type</Label>
        <Select value={propertyType} onValueChange={setPropertyType}>
          <SelectTrigger id="search-type" className="w-full">
            <SelectValue placeholder="Property Type">
              {propertyType === "any" ? "Any type" : propertyType}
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
      </div>

      <Button type="submit" size="lg" className="w-full sm:w-auto">
        <SearchIcon />
        Find My Home
      </Button>
    </form>
  );
}

function MapInput({ value, onChange }) {
  return (
    <InputGroup>
      <InputGroupAddon>
        <MapPinIcon />
      </InputGroupAddon>
      <InputGroupInput
        id="search-location"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="City or area"
      />
    </InputGroup>
  );
}
