import * as React from "react";
import { FileTextIcon, UploadIcon } from "lucide-react";
import { SchemaForm, buildInitialFormData } from "@/components/common/SchemaForm";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { cn } from "@/lib/utils";

function normalizeDocs(value) {
  if (!value) return [];
  if (Array.isArray(value)) return value.filter(Boolean);
  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
}

function getDocUrl(doc) {
  if (!doc) return null;
  return doc.filepath || doc.url || null;
}

function inferOwnershipClaim(landlord) {
  if (landlord?.ownership_claim === "owner" || landlord?.ownership_claim === "authorized") {
    return landlord.ownership_claim;
  }
  if (normalizeDocs(landlord?.ownership_document).length) return "owner";
  if (normalizeDocs(landlord?.authorization_document).length) return "authorized";
  return "owner";
}

function DocumentField({
  label,
  helperText,
  required = false,
  file = null,
  existing = [],
  onChange,
  disabled = false,
}) {
  const inputRef = React.useRef(null);
  const existingDocs = normalizeDocs(existing);
  const existingUrl = getDocUrl(existingDocs[0]);

  return (
    <div className="flex flex-col gap-2 sm:col-span-2">
      <Label>
        {label}
        {required ? <span className="text-destructive">*</span> : null}
      </Label>
      <p className="text-xs text-muted-foreground">{helperText}</p>

      {existingUrl && !file ? (
        <a
          href={existingUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-2 text-sm text-accent-text underline-offset-4 hover:underline"
        >
          <FileTextIcon className="size-4" />
          {existingDocs[0]?.filename || "View current document"}
        </a>
      ) : null}

      {file ? (
        <p className="truncate text-sm text-muted-foreground">{file.name}</p>
      ) : null}

      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={disabled}
          onClick={() => inputRef.current?.click()}
        >
          <UploadIcon />
          {existingUrl || file ? "Replace document" : "Upload document"}
        </Button>
        {file ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={disabled}
            onClick={() => onChange?.(null)}
          >
            Clear
          </Button>
        ) : null}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/*,.pdf,.doc,.docx"
        className="hidden"
        disabled={disabled}
        onChange={(event) => {
          const selected = event.target.files?.[0] ?? null;
          onChange?.(selected);
          event.target.value = "";
        }}
      />
    </div>
  );
}

export function LandlordForm({ mode = "add", initialLandlord = null, submitting, onSubmit }) {
  const isEdit = mode === "edit";

  const overrides = React.useMemo(() => {
    if (!initialLandlord) return {};
    return {
      _national_id: initialLandlord.national_id ?? "",
      _business_name: initialLandlord.business_name ?? "",
      _address: initialLandlord.address ?? "",
      _city: initialLandlord.city ?? "",
      _bio: initialLandlord.bio ?? "",
    };
  }, [initialLandlord]);

  const [ownershipClaim, setOwnershipClaim] = React.useState(() =>
    inferOwnershipClaim(initialLandlord)
  );
  const [idFile, setIdFile] = React.useState(null);
  const [ownershipFile, setOwnershipFile] = React.useState(null);
  const [authorizationFile, setAuthorizationFile] = React.useState(null);
  const [docError, setDocError] = React.useState("");

  const handleClaimChange = (value) => {
    setOwnershipClaim(value);
    setDocError("");
    if (value === "owner") {
      setAuthorizationFile(null);
    } else {
      setOwnershipFile(null);
    }
  };

  const schema = React.useMemo(
    () => ({
      _business_name: {
        type: "text",
        label: "Business Name",
        placeholder: "Business or trade name",
        group: 1,
      },
      _national_id: {
        type: "text",
        label: "National ID",
        placeholder: "National ID number",
        group: 1,
        required: true,
      },
      _city: {
        type: "text",
        label: "City",
        placeholder: "City",
        group: 1,
      },
      _address: {
        type: "textarea",
        label: "Address",
        placeholder: "Full address",
        group: 2,
      },
      _bio: {
        type: "textarea",
        label: "Bio",
        placeholder: "Short introduction",
        group: 2,
      },
      documents: {
        type: "custom",
        group: 3,
        render: () => (
          <div className={cn("flex flex-col gap-6")}>
            <div className="flex flex-col gap-3">
              <Label>
                Property relationship
                <span className="text-destructive">*</span>
              </Label>
              <p className="text-xs text-muted-foreground">
                Choose one. Owners upload a deed/title; authorized managers upload a POA or
                authorization letter.
              </p>
              <RadioGroup
                value={ownershipClaim}
                onValueChange={handleClaimChange}
                className="flex flex-col gap-3"
                disabled={submitting}
              >
                <Label className="flex items-start gap-2 font-normal">
                  <RadioGroupItem value="owner" className="mt-1" />
                  <span className="flex flex-col gap-0.5">
                    <span>I own the property</span>
                    <span className="text-xs text-muted-foreground">
                      Upload ownership deed or title certificate
                    </span>
                  </span>
                </Label>
                <Label className="flex items-start gap-2 font-normal">
                  <RadioGroupItem value="authorized" className="mt-1" />
                  <span className="flex flex-col gap-0.5">
                    <span>I am authorized to manage it</span>
                    <span className="text-xs text-muted-foreground">
                      Upload power of attorney or written authorization
                    </span>
                  </span>
                </Label>
              </RadioGroup>
            </div>

            <DocumentField
              label="National ID document"
              helperText="Scan or photo of your national ID."
              required
              file={idFile}
              existing={initialLandlord?.id_document}
              onChange={setIdFile}
              disabled={submitting}
            />

            {ownershipClaim === "owner" ? (
              <DocumentField
                label="Property ownership document"
                helperText="Deed, title certificate, or ownership proof for the property."
                required
                file={ownershipFile}
                existing={initialLandlord?.ownership_document}
                onChange={setOwnershipFile}
                disabled={submitting}
              />
            ) : (
              <DocumentField
                label="Authorization document"
                helperText="Power of attorney or written authorization to manage/rent the property."
                required
                file={authorizationFile}
                existing={initialLandlord?.authorization_document}
                onChange={setAuthorizationFile}
                disabled={submitting}
              />
            )}

            {docError ? (
              <p className="text-xs text-destructive">{docError}</p>
            ) : null}
          </div>
        ),
      },
    }),
    [
      ownershipClaim,
      idFile,
      ownershipFile,
      authorizationFile,
      initialLandlord,
      submitting,
      docError,
    ]
  );

  const [formData, setFormData] = React.useState(() =>
    buildInitialFormData(schema, overrides)
  );

  const groups = [
    { id: 1, name: "Identity" },
    { id: 2, name: "Profile" },
    {
      id: 3,
      name: "Property Documents",
      description:
        "Upload either ownership proof or authorization — not both.",
    },
  ];

  const handleSubmit = () => {
    if (!idFile && !normalizeDocs(initialLandlord?.id_document).length) {
      setDocError("Please upload your national ID document.");
      return;
    }

    const hasOwnership =
      ownershipFile || normalizeDocs(initialLandlord?.ownership_document).length;
    const hasAuthorization =
      authorizationFile ||
      normalizeDocs(initialLandlord?.authorization_document).length;

    if (ownershipClaim === "owner" && !hasOwnership) {
      setDocError("Please upload your property ownership document.");
      return;
    }
    if (ownershipClaim === "authorized" && !hasAuthorization) {
      setDocError("Please upload your authorization document.");
      return;
    }
    setDocError("");

    const fd = new FormData();
    if (isEdit && initialLandlord?.id != null) {
      fd.append("id", initialLandlord.id);
    }
    fd.append("_national_id", formData._national_id.value ?? "");
    fd.append("_business_name", formData._business_name.value ?? "");
    fd.append("_address", formData._address.value ?? "");
    fd.append("_city", formData._city.value ?? "");
    fd.append("_bio", formData._bio.value ?? "");
    fd.append("_ownership_claim", ownershipClaim);

    if (idFile) fd.append("id_file", idFile);
    if (ownershipClaim === "owner" && ownershipFile) {
      fd.append("ownership_file", ownershipFile);
    }
    if (ownershipClaim === "authorized" && authorizationFile) {
      fd.append("authorization_file", authorizationFile);
    }

    onSubmit(fd);
  };

  return (
    <SchemaForm
      schema={schema}
      groups={groups}
      formData={formData}
      setFormData={setFormData}
      onSubmit={handleSubmit}
      submitLabel={isEdit ? "Update Profile" : "Submit for Verification"}
      loading={submitting}
    />
  );
}
