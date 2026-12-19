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
