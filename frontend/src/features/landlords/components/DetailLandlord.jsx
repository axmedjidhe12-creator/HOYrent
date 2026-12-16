import { toast } from "sonner";
import { confirmAction } from "@/lib/confirm";
import { StatusBadge } from "@/components/common/StatusBadge";
import {
  useGetLandlordQuery,
  useVerifyLandlordMutation,
} from "@/features/landlords/api/landlordsApiSlice";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { ErrorAlert } from "@/components/error-alert";
import { usePermissions } from "@/hooks/usePermissions";
import {
  CheckCircleIcon,
  FileTextIcon,
  MapPinIcon,
  UserIcon,
  XCircleIcon,
} from "lucide-react";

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

function DocumentLinks({ label, docs }) {
  const items = normalizeDocs(docs);
  return (
    <div className="flex flex-col gap-0.5 border-b py-2 last:border-b-0 sm:flex-row sm:items-start sm:justify-between">
      <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
        <FileTextIcon className="size-3.5" />
        {label}
      </div>
      <div className="flex flex-col items-start gap-1 sm:items-end">
        {items.length ? (
          items.map((doc, index) => {
            const href = doc?.filepath || doc?.url;
            if (!href) return null;
            return (
              <a
                key={`${href}-${index}`}
                href={href}
                target="_blank"
                rel="noreferrer"
                className="text-sm text-accent-text underline-offset-4 hover:underline"
              >
                {doc.filename || `Document ${index + 1}`}
              </a>
            );
          })
        ) : (
          <span className="text-sm">—</span>
        )}
      </div>
    </div>
  );
}

export default function DetailLandlord({ landlordId }) {
  const { canAccess } = usePermissions();
  const canVerify = canAccess(["Verify Landlords", "Manage Verifications"]);
  const {
    data: landlord,
    isLoading,
    isError,
  } = useGetLandlordQuery(landlordId, { skip: !landlordId });
  const [verifyLandlord, { isLoading: isVerifying }] = useVerifyLandlordMutation();

  const handleVerify = async (status) => {
    try {
      const result = await verifyLandlord({
        id: landlordId,
        _status: status,
        _rejection_reason: status === "rejected" ? "Rejected by inspector" : null,
      }).unwrap();
      if (result?.error) {
        toast.error("Verification failed", { description: result?.message });
        return;
      }
      toast.success(result?.message || `Landlord ${status}`);
    } catch (err) {
      toast.error("Verification failed", {
        description: err?.data?.message || err?.message || "Please try again.",
      });
    }
  };

  const handleReject = async () => {
    const revoking = landlord.verification_status === "verified";
    const confirmed = await confirmAction({
      title: revoking ? "Revoke this approval?" : "Reject this landlord?",
      description: `${landlord.business_name || "This landlord"} will be marked as rejected. You can approve it again later.`,
      action: revoking ? "Revoke" : "Reject",
    });
    if (confirmed) handleVerify("rejected");
  };

  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <Spinner />
      </div>
    );
  }

  if (isError || !landlord || landlord.error) {
    return (
      <ErrorAlert
        title="Failed to load landlord"
        description={landlord?.message || "We could not load this landlord profile."}
      />
    );
  }

  const user = landlord.LandlordUser;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="flex size-16 items-center justify-center rounded-lg border bg-muted">
            <UserIcon className="size-8 text-muted-foreground" />
          </div>
          <div className="flex flex-col gap-1">
            <h3 className="text-h3">
              {landlord.business_name ||
                `${user?.first_name ?? ""} ${user?.last_name ?? ""}`.trim() ||
                "Landlord"}
            </h3>
            <StatusBadge status={landlord.verification_status} />
          </div>
        </div>

        {canVerify ? (
          <div className="flex items-center gap-2">
            {landlord.verification_status === "pending" ||
            landlord.verification_status === "verified" ? (
              <Button
                variant="destructive"
                disabled={isVerifying}
                onClick={handleReject}
              >
                <XCircleIcon />
                {landlord.verification_status === "verified"
                  ? "Revoke / Reject"
                  : "Reject"}
              </Button>
            ) : null}
            {landlord.verification_status === "pending" ||
            landlord.verification_status === "rejected" ? (
              <Button
                disabled={isVerifying}
                onClick={() => handleVerify("verified")}
              >
                {isVerifying ? <Spinner /> : null}
                <CheckCircleIcon />
                {landlord.verification_status === "rejected"
                  ? "Re-approve"
                  : "Approve"}
              </Button>
            ) : null}
          </div>
        ) : null}
      </div>

      <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
        <div className="flex flex-col gap-4">
          <h4 className="text-h3">
            Identity
          </h4>
          <div className="surface-card overflow-hidden p-4">
            <DetailRow label="National ID" value={landlord.national_id} />
            <DetailRow
              label="Owner"
              value={`${user?.first_name ?? ""} ${user?.last_name ?? ""}`.trim()}
              icon={UserIcon}
            />
            <DetailRow label="Email" value={user?.email} />
            <DetailRow label="Phone" value={user?.phone} />
          </div>
        </div>

        <div className="flex flex-col gap-4">
          <h4 className="text-h3">
            Location & Bio
          </h4>
          <div className="surface-card overflow-hidden p-4">
            <DetailRow label="City" value={landlord.city} icon={MapPinIcon} />
            <DetailRow label="Address" value={landlord.address} />
            <DetailRow label="Bio" value={landlord.bio} />
            {landlord.rejection_reason ? (
              <DetailRow label="Rejection Reason" value={landlord.rejection_reason} />
            ) : null}
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-4">
        <h4 className="text-h3">
          Property Documents
        </h4>
        <div className="surface-card overflow-hidden p-4">
          <DetailRow
            label="Relationship"
            value={
              landlord.ownership_claim === "authorized"
                ? "Authorized to manage"
                : landlord.ownership_claim === "owner"
                  ? "Property owner"
                  : normalizeDocs(landlord.ownership_document).length
                    ? "Property owner"
                    : normalizeDocs(landlord.authorization_document).length
                      ? "Authorized to manage"
                      : "—"
            }
          />
          <DocumentLinks label="National ID document" docs={landlord.id_document} />
          {landlord.ownership_claim === "authorized" ||
          (!landlord.ownership_claim &&
            normalizeDocs(landlord.authorization_document).length &&
            !normalizeDocs(landlord.ownership_document).length) ? (
            <DocumentLinks
              label="Authorization document"
              docs={landlord.authorization_document}
            />
          ) : (
            <DocumentLinks
              label="Property ownership document"
              docs={landlord.ownership_document}
            />
          )}
        </div>
      </div>
    </div>
  );
}
