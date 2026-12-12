import { useGetClientQuery } from "@/features/clients/api/clientsApiSlice";
import { Badge } from "@/components/ui/badge";
import { Spinner } from "@/components/ui/spinner";
import { ErrorAlert } from "@/components/error-alert";
import { UserIcon, MailIcon, PhoneIcon, MapPinIcon, KeyIcon, InfoIcon } from "lucide-react";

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

export default function DetailClient({ clientId }) {
  const {
    data: client,
    isLoading,
    isError,
  } = useGetClientQuery(clientId, { skip: !clientId });

  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <Spinner />
      </div>
    );
  }

  if (isError || !client) {
    return (
      <ErrorAlert
        title="Failed to load client"
        description="We could not load this client's details. Please try again."
      />
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-4">
        <div className="flex size-16 items-center justify-center rounded-lg border bg-muted">
          <UserIcon className="size-8 text-muted-foreground" />
        </div>
        <div className="flex flex-col gap-1">
          <h3 className="text-lg font-semibold">{client.full_name}</h3>
          <div className="flex items-center gap-2">
            <Badge variant="outline">{client.companiesCount ?? 0} Companies</Badge>
            <Badge variant="secondary">{client.licenses ?? 0} Licenses</Badge>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
        <div className="flex flex-col gap-4">
          <h4 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
            Contact Details
          </h4>
          <div className="overflow-hidden rounded-lg border p-4">
            <DetailRow label="Email" value={client.email} icon={MailIcon} />
            <DetailRow label="Phone" value={client.phone} icon={PhoneIcon} />
            <DetailRow label="Address" value={client.address} icon={MapPinIcon} />
          </div>
        </div>

        <div className="flex flex-col gap-4">
          <h4 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
            Account Info
          </h4>
          <div className="overflow-hidden rounded-lg border p-4">
            <DetailRow label="Client ID" value={client.id} icon={KeyIcon} />
            <DetailRow label="Licenses" value={client.licenses} />
            <DetailRow label="Registered Companies" value={client.companiesCount} />
          </div>
        </div>

        <div className="flex flex-col gap-4 md:col-span-2">
          <h4 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
            About Client
          </h4>
          <div className="overflow-hidden rounded-lg border p-4">
            <div className="flex items-start gap-2">
              <InfoIcon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
              <p className="text-sm leading-relaxed">
                {client.about_client || "No additional information provided."}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
