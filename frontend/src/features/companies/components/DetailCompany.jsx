import { useGetCompanyQuery } from "@/features/companies/api/companiesApiSlice";
import { Badge } from "@/components/ui/badge";
import { Spinner } from "@/components/ui/spinner";
import { ErrorAlert } from "@/components/error-alert";
import { Building2Icon, GlobeIcon, MailIcon, PhoneIcon } from "lucide-react";

function DetailRow({ label, value, icon: Icon }) {
  return (
    <div className="flex flex-col gap-0.5 border-b py-2 last:border-b-0 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
        {Icon && <Icon className="size-3.5" />}
        {label}
      </div>
      <span className="text-sm">{value || "—"}</span>
    </div>
  );
}

export default function DetailCompany({ companyId }) {
  const {
    data: company,
    isLoading,
    isError,
  } = useGetCompanyQuery(companyId, { skip: !companyId });

  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <Spinner />
      </div>
    );
  }

  if (isError || !company) {
    return (
      <ErrorAlert
        title="Failed to load company"
        description="We could not load this company's details. Please try again."
      />
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-4">
        <div className="flex size-16 items-center justify-center rounded-lg border bg-muted">
          <Building2Icon className="size-8 text-muted-foreground" />
        </div>
        <div className="flex flex-col gap-1">
          <h3 className="text-lg font-semibold">{company.name}</h3>
          <div className="flex items-center gap-2">
            <Badge variant="outline">{company.industry || "General"}</Badge>
            <div
              className="size-3 rounded-full border"
              style={{ backgroundColor: company.primary_color }}
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
        <div className="flex flex-col gap-4">
          <h4 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
            Basic Contact
          </h4>
          <div className="overflow-hidden rounded-lg border p-4">
            <DetailRow label="Email" value={company.email} icon={MailIcon} />
            <DetailRow label="Phone" value={company.phone} icon={PhoneIcon} />
            <DetailRow label="Website" value={company.website} icon={GlobeIcon} />
          </div>
        </div>

        <div className="flex flex-col gap-4">
          <h4 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
            Location
          </h4>
          <div className="overflow-hidden rounded-lg border p-4">
            <DetailRow label="Street" value={company.street} />
            <DetailRow label="City" value={company.city} />
            <DetailRow label="State / Province" value={company.stateprovince} />
            <DetailRow label="Country" value={company.country} />
            <DetailRow label="Postal Code" value={company.zippostal_code} />
          </div>
        </div>

        <div className="flex flex-col gap-4">
          <h4 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
            Financial & System
          </h4>
          <div className="overflow-hidden rounded-lg border p-4">
            <DetailRow
              label="Tax Rate"
              value={
                company.default_tax_rate != null
                  ? `${company.default_tax_rate}%`
                  : null
              }
            />
            <DetailRow
              label="Client"
              value={company.ClientCompany?.full_name}
            />
            <DetailRow
              label="Created By"
              value={company.added_user_name || "System"}
            />
            <DetailRow
              label="Created At"
              value={
                company.createdAt
                  ? new Date(company.createdAt).toLocaleDateString()
                  : null
              }
            />
          </div>
        </div>
      </div>
    </div>
  );
}
