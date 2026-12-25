import { toast } from "sonner";
import { VerifiedBadge } from "@/components/common/VerifiedBadge";
import { confirmAction } from "@/lib/confirm";
import { StatusBadge } from "@/components/common/StatusBadge";
import { useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import {
  useGetPropertyQuery,
  useVerifyPropertyMutation,
} from "@/features/properties/api/propertiesApiSlice";
import { useCreateRentalRequestMutation } from "@/features/rental-requests/api/rentalRequestsApiSlice";
import { useGetMyQueuesQuery } from "@/features/queue/api/queueApiSlice";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { ErrorAlert } from "@/components/error-alert";
import { usePermissions } from "@/hooks/usePermissions";
import { setEditId } from "@/app/slices/commonSlice";
import { selectCurrentUser } from "@/features/auth/store/authSlice";
import {
  CheckCircleIcon,
  MailIcon,
  MapPinIcon,
  PhoneIcon,
  UserIcon,
  XCircleIcon,
} from "lucide-react";
import { PropertyImageGallery } from "./PropertyImagesField";
import {
  filterMyQueueEntries,
  propertyAcceptsQueueJoin,
} from "@/utils/rentalQueue";

function DetailRow({ label, value, icon: Icon }) {
  return (
    <div className="flex flex-col gap-0.5 border-b py-2 last:border-b-0 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
        {Icon && <Icon className="size-3.5" />}
        {label}
      </div>
      <span className="text-sm tabular-nums">{value || "—"}</span>
    </div>
  );
}

export default function DetailProperty({ propertyId }) {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const currentUser = useSelector(selectCurrentUser);
  const { canAccess } = usePermissions();
  const canVerify = canAccess(["Verify Properties", "Manage Verifications"]);
  const canApply = canAccess(["Submit Rental Request"]);
  const canViewQueue = canAccess(["View Queue", "Manage Rental Queue", "View Properties", "View Own Requests"]);
  const isTenantApplicant =
    canApply &&
    !canAccess([
      "View Properties",
      "Add Properties",
      "Edit Properties",
      "Manage Rental Queue",
      "View Own Properties",
      "Edit Own Properties",
      "View Own Requests",
    ]);

  const {
    data: property,
    isLoading,
    isError,
  } = useGetPropertyQuery(propertyId, { skip: !propertyId });
  const [verifyProperty, { isLoading: isVerifying }] = useVerifyPropertyMutation();
  const [createRequest, { isLoading: isApplying }] = useCreateRentalRequestMutation();
  const { data: myQueuesData, isFetching: myQueuesFetching } = useGetMyQueuesQuery(
    currentUser?.id,
    { skip: !canApply || !currentUser?.id }
  );

  const myQueueEntries = filterMyQueueEntries(myQueuesData?.queue, currentUser?.id);
  const queueLimit = myQueuesData?.max ?? 5;
  const activeQueueCount = myQueueEntries.length;
  const atQueueLimit = activeQueueCount >= queueLimit;
  const myQueueEntry = myQueueEntries.find(
    (entry) => Number(entry.property_id) === Number(propertyId)
  );
  const alreadyInQueue = Boolean(myQueueEntry);
  const canJoinProperty =
    propertyAcceptsQueueJoin(property) && !myQueuesFetching;

  const handleVerify = async (status) => {
    try {
      const result = await verifyProperty({
        id: propertyId,
        _status: status,
        _rejection_reason: status === "rejected" ? "Rejected by inspector" : null,
      }).unwrap();
      if (result?.error) {
        toast.error("Verification failed", { description: result?.message });
        return;
      }
      toast.success(result?.message || `Property ${status}`);
    } catch (err) {
      toast.error("Verification failed", {
        description: err?.data?.message || err?.message || "Please try again.",
      });
    }
  };

  const handleReject = async () => {
    const revoking = property.is_verified;
    const confirmed = await confirmAction({
      title: revoking ? "Revoke this approval?" : "Reject this property?",
      description: `${property.title || "This property"} will be marked as rejected. You can approve it again later.`,
      action: revoking ? "Revoke" : "Reject",
    });
    if (confirmed) handleVerify("rejected");
  };

  const handleApply = async () => {
    try {
      const result = await createRequest({ _property_id: propertyId }).unwrap();
      if (result?.error) {
        toast.error("Could not join queue", { description: result?.message });
        return;
      }
      toast.success(result?.message || "Joined rental queue", {
        description: result?.queue_position
          ? `Your position: #${result.queue_position}`
          : undefined,
      });
      if (isTenantApplicant) {
        navigate("/queue");
      } else {
        dispatch(setEditId({ feature: "property", id: propertyId }));
        navigate("/queue");
      }
    } catch (err) {
      toast.error("Could not join queue", {
        description: err?.data?.message || err?.message || "Please try again.",
      });
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <Spinner />
      </div>
    );
  }

  if (isError || !property || property.error) {
    return (
      <ErrorAlert
        title="Failed to load property"
        description={property?.message || "We could not load this property."}
      />
    );
  }

  const landlord = property.PropertyLandlord;
  const priceLabel =
    property.price != null
      ? `${property.price} ${property.currency || "ETB"}`
      : null;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h3 className="text-h3">{property.title}</h3>
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={property.status} />
            {property.is_verified ? (
              <VerifiedBadge />
            ) : (
              <StatusBadge status="unverified" />
            )}
            <Badge variant="outline">{property.property_type}</Badge>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canVerify ? (
            <>
              {property.status === "pending_verification" ||
              property.is_verified ? (
                <Button
                  variant="destructive"
                  disabled={isVerifying}
                  onClick={handleReject}
                >
                  <XCircleIcon />
                  {property.is_verified ? "Revoke / Reject" : "Reject"}
                </Button>
              ) : null}
              {property.status === "pending_verification" ||
              !property.is_verified ? (
                <Button
                  disabled={isVerifying}
                  onClick={() => handleVerify("verified")}
                >
                  {isVerifying ? <Spinner /> : null}
                <CheckCircleIcon />
                  {property.status === "pending_verification" ||
                  !property.rejection_reason
                    ? "Approve"
                    : "Re-approve"}
                </Button>
              ) : null}
            </>
          ) : null}
          {canApply && alreadyInQueue ? (
            <Button variant="outline" onClick={() => navigate("/queue")}>
              In Queue (#{myQueueEntry.queue_position})
            </Button>
          ) : canApply && canJoinProperty ? (
            <Button
              disabled={isApplying || atQueueLimit}
              onClick={handleApply}
              title={
                atQueueLimit
                  ? `You can only join up to ${queueLimit} property queues`
                  : undefined
              }
            >
              {isApplying ? <Spinner /> : null}
              Join Queue
            </Button>
          ) : canApply && property.status === "rented" ? (
            <StatusBadge status="rented" />
          ) : null}
          {canApply && atQueueLimit && !alreadyInQueue ? (
            <span className="text-xs text-muted-foreground">
              Queue limit reached ({activeQueueCount}/{queueLimit})
            </span>
          ) : null}
          {canViewQueue && !isTenantApplicant ? (
            <Button
              variant="outline"
              onClick={() => {
                dispatch(setEditId({ feature: "property", id: propertyId }));
                navigate("/queue");
              }}
            >
              View Queue
            </Button>
          ) : null}
        </div>
      </div>

      <PropertyImageGallery images={property.images} title={property.title} />

      <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
        <div className="flex flex-col gap-4">
          <h4 className="text-h3">
            Details
          </h4>
          <div className="surface-card overflow-hidden p-4">
            <DetailRow label="Rent" value={priceLabel} />
            <DetailRow label="Bedrooms" value={property.bedrooms} />
            <DetailRow label="Bathrooms" value={property.bathrooms} />
            <DetailRow label="Area (sqm)" value={property.area_sqm} />
            <DetailRow
              label="Available"
              value={property.is_available ? "Yes" : "No"}
            />
          </div>
        </div>

        <div className="flex flex-col gap-4">
          <h4 className="text-h3">
            Location
          </h4>
          <div className="surface-card overflow-hidden p-4">
            <DetailRow label="City" value={property.city} icon={MapPinIcon} />
            <DetailRow label="Address" value={property.address} />
            <DetailRow label="Country" value={property.country} />
            <DetailRow label="Description" value={property.description} />
          </div>
        </div>

        <div className="flex flex-col gap-4 md:col-span-2">
          <h4 className="text-h3">
            Landlord Contact
          </h4>
          <div className="surface-card overflow-hidden p-4">
            <DetailRow
              label="Name"
              value={`${landlord?.first_name ?? ""} ${landlord?.last_name ?? ""}`.trim()}
              icon={UserIcon}
            />
            <DetailRow
              label="Email"
              value={
                landlord?.email ? (
                  <a
                    href={`mailto:${landlord.email}`}
                    className="text-accent-text hover:underline"
                  >
                    {landlord.email}
                  </a>
                ) : null
              }
              icon={MailIcon}
            />
            <DetailRow
              label="Phone"
              value={
                landlord?.phone ? (
                  <a
                    href={`tel:${landlord.phone}`}
                    className="text-accent-text hover:underline"
                  >
                    {landlord.phone}
                  </a>
                ) : null
              }
              icon={PhoneIcon}
            />
            <DetailRow label="Username" value={landlord?.username} />
          </div>
        </div>
      </div>
    </div>
  );
}
