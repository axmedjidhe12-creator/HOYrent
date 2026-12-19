import * as React from "react";
import { ImagePlusIcon, XIcon } from "lucide-react";
import { SchemaForm } from "@/components/common/SchemaForm";
import { buildInitialFormData } from "@/components/common/schemaFormData";
import { BrandLogo } from "@/components/common/BrandLogo";
import { useGetClientsQuery } from "@/features/clients/api/clientsApiSlice";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { getCountryByCode, DEFAULT_COUNTRY_CODE } from "@/data/countries";
import { LIGHT_TOKENS } from "@/styles/tokens";

function extractCompanyLogoUrl(company) {
  const raw = company?.company_logo;
  if (!raw) return "";
  if (Array.isArray(raw)) return raw[0]?.filepath ?? "";
  if (typeof raw === "string") {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed[0]?.filepath ?? "";
    } catch {
      return raw;
    }
  }
  return "";
}

/**
 * Reusable company form shared by AddCompany and EditCompany.
 */
export function CompanyForm({ mode = "add", initialCompany = null, submitting, onSubmit }) {
  const { data: clientsData, isLoading: clientsLoading } = useGetClientsQuery();
  const clients = React.useMemo(
    () => (Array.isArray(clientsData) ? clientsData : []),
    [clientsData]
  );
  const isEdit = mode === "edit";

  const overrides = React.useMemo(() => {
    if (!initialCompany) {
      return {
        _primary_color: LIGHT_TOKENS["--primary"],
        _country: getCountryByCode(DEFAULT_COUNTRY_CODE)?.name ?? "Ethiopia",
      };
    }
    return {
      _name: initialCompany.name ?? "",
      _email: initialCompany.email ?? "",
      _phone: initialCompany.phone ?? "",
      _website: initialCompany.website ?? "",
      _street: initialCompany.street ?? "",
      _city: initialCompany.city ?? "",
      _stateprovince: initialCompany.stateprovince ?? "",
      _country: initialCompany.country ?? "",
      _zippostal_code: initialCompany.zippostal_code ?? "",
      _primary_color: initialCompany.primary_color ?? LIGHT_TOKENS["--primary"],
      _default_tax_rate: initialCompany.default_tax_rate ?? "",
      record_client_id: initialCompany.record_client_id ?? "",
    };
  }, [initialCompany]);

  const [logoUrl, setLogoUrl] = React.useState(() => extractCompanyLogoUrl(initialCompany));
  const logoInputRef = React.useRef(null);

  const schema = React.useMemo(
    () => ({
      _name: { type: "text", label: "Company Name", placeholder: "Company name", group: 1, required: true },
      _email: { type: "email", label: "Email", placeholder: "company@example.com", group: 1, required: true },
      _phone: { type: "phone", label: "Phone", placeholder: "Phone number", group: 1 },
      _website: { type: "url", label: "Website", placeholder: "https://...", group: 1 },
      record_client_id: {
        type: "select",
        label: "Client",
        placeholder: "Select a client",
        group: 1,
        required: true,
        options: clients.map((c) => ({ value: c.id, label: c.full_name })),
      },
      
      _street: { type: "text", label: "Street", placeholder: "Street address", group: 2 },
      _city: { type: "text", label: "City", placeholder: "City", group: 2 },
      _stateprovince: { type: "text", label: "State / Province", placeholder: "State or Province", group: 2 },
      _country: { type: "country", label: "Country", placeholder: "Select country", group: 2 },
      _zippostal_code: { type: "text", label: "Zip / Postal Code", placeholder: "Zip or Postal code", group: 2 },
      
      _primary_color: { type: "color", label: "Primary Color", group: 3 },
      _default_tax_rate: { type: "number", label: "Default Tax Rate (%)", placeholder: "0.00", group: 3 },
      _company_logo: {
        type: "custom",
        label: "Company Logo",
        group: 3,
        render: () => (
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="company-logo-url">Company Logo</Label>
            <div className="flex flex-wrap items-center gap-3">
              {logoUrl ? (
                <img
                  src={logoUrl}
                  alt="Company logo"
                  className="size-10 shrink-0 rounded-md border object-contain"
                />
              ) : (
                <BrandLogo className="size-10" />
              )}
              <Input
                id="company-logo-url"
                className="min-w-48 flex-1"
                placeholder="https://... or upload an image"
                value={logoUrl}
                onChange={(event) => setLogoUrl(event.target.value)}
              />
              <input
                ref={logoInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (!file || !file.type.startsWith("image/")) return;
                  const reader = new FileReader();
                  reader.onload = () => {
                    if (typeof reader.result === "string") setLogoUrl(reader.result);
                  };
                  reader.readAsDataURL(file);
                  event.target.value = "";
                }}
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => logoInputRef.current?.click()}
              >
                <ImagePlusIcon />
                Upload
              </Button>
              {logoUrl ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label="Clear company logo"
                  onClick={() => setLogoUrl("")}
                >
                  <XIcon />
                </Button>
              ) : null}
            </div>
          </div>
        ),
      },
    }),
    [clients, logoUrl]
  );

  const [formData, setFormData] = React.useState(() =>
    buildInitialFormData(schema, overrides)
  );

  const groups = [
    { id: 1, name: "Basic Information" },
    { id: 2, name: "Location" },
    { id: 3, name: "Preferences & Tax" },
  ];

  const handleSubmit = () => {
    const payload = {
      _name: formData._name.value,
      _email: formData._email.value,
      _phone: formData._phone.value,
      _website: formData._website.value,
      _street: formData._street.value,
      _city: formData._city.value,
      _stateprovince: formData._stateprovince.value,
      _country: formData._country.value,
      _zippostal_code: formData._zippostal_code.value,
      _primary_color: formData._primary_color.value,
      _default_tax_rate: formData._default_tax_rate.value ? Number(formData._default_tax_rate.value) : null,
      _company_logo: logoUrl ? [{ filepath: logoUrl }] : [],
      record_client_id: formData.record_client_id.value,
    };

    if (isEdit && initialCompany?.id != null) {
      payload.id = initialCompany.id;
    }

    onSubmit(payload);
  };

  if (clientsLoading) {
    return (
      <div className="flex justify-center py-12">
        <Spinner />
      </div>
    );
  }

  return (
    <SchemaForm
      schema={schema}
      groups={groups}
      formData={formData}
      setFormData={setFormData}
      onSubmit={handleSubmit}
      submitLabel={isEdit ? "Update Company" : "Create Company"}
      loading={submitting}
    />
  );
}
