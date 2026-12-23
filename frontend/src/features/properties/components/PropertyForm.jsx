import * as React from "react";
import { SchemaForm } from "@/components/common/SchemaForm";
import { buildInitialFormData } from "@/components/common/schemaFormData";
import { normalizePropertyImages, toStoredImage } from "@/features/properties/utils/propertyImages";
import { PropertyImagesField } from "./PropertyImagesField";
import { getCountryByCode, DEFAULT_COUNTRY_CODE } from "@/data/countries";

const PROPERTY_TYPES = [
  "Apartment",
  "House",
  "Villa",
  "Studio",
  "Room",
  "Other",
].map((value) => ({ value, label: value }));

const CURRENCIES = ["ETB", "USD", "EUR", "SOS"].map((value) => ({
  value,
  label: value,
}));

// A home needs 3 to 12 photos; the server and the mobile app ask for the same.
const MIN_IMAGES = 3;

export function PropertyForm({ mode = "add", initialProperty = null, submitting, onSubmit }) {
  const isEdit = mode === "edit";
  const [imagesError, setImagesError] = React.useState("");

  const overrides = React.useMemo(() => {
    if (!initialProperty) {
      return {
        _currency: "ETB",
        _property_type: "Apartment",
        _is_available: true,
        _country: getCountryByCode(DEFAULT_COUNTRY_CODE)?.name ?? "Ethiopia",
      };
    }
    return {
      _title: initialProperty.title ?? "",
      _description: initialProperty.description ?? "",
      _address: initialProperty.address ?? "",
      _city: initialProperty.city ?? "",
      _stateprovince: initialProperty.stateprovince ?? "",
      _country: initialProperty.country ?? "",
      _zippostal_code: initialProperty.zippostal_code ?? "",
      _price: initialProperty.price ?? "",
      _currency: initialProperty.currency ?? "ETB",
      _bedrooms: initialProperty.bedrooms ?? "",
      _bathrooms: initialProperty.bathrooms ?? "",
      _area_sqm: initialProperty.area_sqm ?? "",
      _property_type: initialProperty.property_type ?? "Apartment",
      _is_available: initialProperty.is_available ?? true,
    };
  }, [initialProperty]);

  const [imagesState, setImagesState] = React.useState(() => ({
    existing: normalizePropertyImages(initialProperty?.images),
    files: [],
  }));

  // Start again from the saved photos when the property is loaded anew.
  const [loadedProperty, setLoadedProperty] = React.useState(initialProperty);
  if (initialProperty && initialProperty !== loadedProperty) {
    setLoadedProperty(initialProperty);
    setImagesState({
      existing: normalizePropertyImages(initialProperty.images),
      files: [],
    });
  }

  const schema = React.useMemo(
    () => ({
      _title: {
        type: "text",
        label: "Title",
        placeholder: "Property title",
        group: 1,
        required: true,
      },
      _property_type: {
        type: "select",
        label: "Property Type",
        placeholder: "Select type",
        group: 1,
        required: true,
        options: PROPERTY_TYPES,
      },
      _price: {
        type: "number",
        label: "Monthly Rent",
        placeholder: "0.00",
        group: 1,
        required: true,
      },
      _currency: {
        type: "select",
        label: "Currency",
        group: 1,
        options: CURRENCIES,
      },
      _bedrooms: {
        type: "number",
        label: "Bedrooms",
        placeholder: "0",
        group: 1,
      },
      _bathrooms: {
        type: "number",
        label: "Bathrooms",
        placeholder: "0",
        group: 1,
      },
      _area_sqm: {
        type: "number",
        label: "Area (sqm)",
        placeholder: "0",
        group: 1,
      },
      _description: {
        type: "textarea",
        label: "Description",
        placeholder: "Describe the property",
        group: 2,
      },
      _address: {
        type: "textarea",
        label: "Address",
        placeholder: "Street address",
        group: 2,
      },
      _city: { type: "text", label: "City", placeholder: "City", group: 2 },
      _stateprovince: {
        type: "text",
        label: "State / Province",
        placeholder: "State or Province",
        group: 2,
      },
      _country: {
        type: "country",
        label: "Country",
        placeholder: "Select country",
        group: 2,
      },
      _zippostal_code: {
        type: "text",
        label: "Zip / Postal Code",
        placeholder: "Postal code",
        group: 2,
      },
      _images: {
        type: "custom",
        group: 3,
        fullWidth: true,
        render: () => (
          <PropertyImagesField
            value={imagesState}
            onChange={(next) => {
              setImagesState(next);
              setImagesError("");
            }}
            minImages={MIN_IMAGES}
            disabled={submitting}
            error={imagesError}
          />
        ),
      },
      ...(isEdit
        ? {
            _is_available: {
              type: "switch",
              label: "Available",
              group: 4,
            },
          }
        : {}),
    }),
    [imagesState, imagesError, isEdit, submitting]
  );

  const [formData, setFormData] = React.useState(() =>
    buildInitialFormData(schema, overrides)
  );

  const groups = [
    { id: 1, name: "Basic Information" },
    { id: 2, name: "Location & Description" },
    { id: 3, name: "Photos" },
    ...(isEdit ? [{ id: 4, name: "Availability" }] : []),
  ];

  const handleSubmit = () => {
    if ((imagesState.existing?.length ?? 0) + (imagesState.files?.length ?? 0) < MIN_IMAGES) {
      setImagesError(`Add at least ${MIN_IMAGES} photos`);
      return;
    }

    const fd = new FormData();

    if (isEdit && initialProperty?.id != null) {
      fd.append("id", String(initialProperty.id));
      fd.append("_is_available", String(!!formData._is_available?.value));
    }

    fd.append("_title", formData._title.value ?? "");
    fd.append("_description", formData._description.value ?? "");
    fd.append("_address", formData._address.value ?? "");
    fd.append("_city", formData._city.value ?? "");
    fd.append("_stateprovince", formData._stateprovince.value ?? "");
    fd.append("_country", formData._country.value ?? "");
    fd.append("_zippostal_code", formData._zippostal_code.value ?? "");
    fd.append(
      "_price",
      formData._price.value !== "" && formData._price.value != null
        ? String(formData._price.value)
        : ""
    );
    fd.append("_currency", formData._currency.value ?? "ETB");
    fd.append(
      "_bedrooms",
      formData._bedrooms.value !== "" && formData._bedrooms.value != null
        ? String(formData._bedrooms.value)
        : ""
    );
    fd.append(
      "_bathrooms",
      formData._bathrooms.value !== "" && formData._bathrooms.value != null
        ? String(formData._bathrooms.value)
        : ""
    );
    fd.append(
      "_area_sqm",
      formData._area_sqm.value !== "" && formData._area_sqm.value != null
        ? String(formData._area_sqm.value)
        : ""
    );
    fd.append("_property_type", formData._property_type.value ?? "Apartment");

    const storedImages = (imagesState.existing || []).map(toStoredImage);
    fd.append("_images", JSON.stringify(storedImages));

    (imagesState.files || []).forEach((file) => {
      fd.append("file", file, file.name);
    });

    onSubmit(fd);
  };

  return (
    <SchemaForm
      schema={schema}
      groups={groups}
      formData={formData}
      setFormData={setFormData}
      onSubmit={handleSubmit}
      submitLabel={isEdit ? "Update Property" : "Submit Property"}
      loading={submitting}
    />
  );
}
