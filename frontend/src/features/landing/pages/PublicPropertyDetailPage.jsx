import { useNavigate, useParams, Link } from "react-router-dom";
import { useSelector } from "react-redux";
import { toast } from "sonner";
import {
  ArrowLeftIcon,
  BedDoubleIcon,
  BathIcon,
  RulerIcon,
  MapPinIcon,
  ShieldCheckIcon,
} from "lucide-react";

import { selectCurrentToken, selectCurrentUser } from "@/features/auth/store/authSlice";
import { usePermissions } from "@/hooks/usePermissions";
import { Badge } from "@/components/ui/badge";
import { VerifiedBadge } from "@/components/common/BrandLogo";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { ErrorAlert } from "@/components/error-alert";
import { PropertyImageGallery } from "@/features/properties/components/PropertyImagesField";
import { useCreateRentalRequestMutation } from "@/features/rental-requests/api/rentalRequestsApiSlice";
import { useGetMyQueuesQuery } from "@/features/queue/api/queueApiSlice";
import { filterMyQueueEntries, propertyAcceptsQueueJoin } from "@/utils/rentalQueue";
import LandingLayout from "../components/LandingLayout";
import { useGetPublicPropertyQuery } from "../api/publicPropertiesApiSlice";

function DetailRow({ label, value }) {
  return (
    <div className="flex items-center justify-between border-b py-2.5 last:border-b-0">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className="text-sm font-medium">{value || "—"}</span>
    </div>
  );
}

export default function PublicPropertyDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const token = useSelector(selectCurrentToken);
  const currentUser = useSelector(selectCurrentUser);
  const isAuthenticated = Boolean(token && currentUser);
  const { canAccess } = usePermissions();
  const canApply = isAuthenticated && canAccess(["Submit Rental Request"]);

  const { data: property, isLoading, isError } = useGetPublicPropertyQuery(id, {
    skip: !id,
  });

  const [createRequest, { isLoading: isApplying }] =
    useCreateRentalRequestMutation();
  const { data: myQueuesData } = useGetMyQueuesQuery(currentUser?.id, {
    skip: !canApply || !currentUser?.id,
  });

  const myQueueEntries = filterMyQueueEntries(myQueuesData?.queue, currentUser?.id);
  const alreadyInQueue = myQueueEntries.some(
    (entry) => Number(entry.property_id) === Number(id)
  );

  const handleApply = async () => {
    if (!isAuthenticated) {
      toast.info("Please sign in to join the rental queue.");
      navigate("/auth/login");
      return;
    }
    if (!canApply) {
      toast.error("Your account is not allowed to submit rental requests.");
      return;
    }
    try {
      const result = await createRequest({ _property_id: id }).unwrap();
      if (result?.error) {
        toast.error("Could not join queue", { description: result?.message });
        return;
      }
      toast.success(result?.message || "Joined rental queue", {
        description: result?.queue_position
          ? `Your position: #${result.queue_position}`
          : undefined,
      });
      navigate("/queue");
    } catch (err) {
      toast.error("Could not join queue", {
        description: err?.data?.message || err?.message || "Please try again.",
      });
    }
  };

  if (isLoading) {
    return (
      <LandingLayout>
        <div className="flex h-64 items-center justify-center">
          <Spinner />
        </div>
      </LandingLayout>
    );
  }

  if (isError || !property || property.error) {
    return (
      <LandingLayout>
        <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
          <ErrorAlert
            title="Property not available"
            description={
              property?.message ||
              "This listing could not be found or is no longer available."
            }
          />
          <Button
            variant="outline"
            className="mt-6"
            nativeButton={false}
            render={<Link to="/listings" />}
          >
            <ArrowLeftIcon />
            Back to listings
          </Button>
        </div>
      </LandingLayout>
    );
  }

  const priceLabel =
    property.price != null
      ? `${Number(property.price).toLocaleString()} ${property.currency || "ETB"}`
      : "Price on request";
  const location = [property.address, property.city, property.country]
    .filter(Boolean)
    .join(", ");
  const canJoin = propertyAcceptsQueueJoin(property);

  return (
    <LandingLayout>
      <section className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <Button
          variant="ghost"
          size="sm"
          className="mb-4"
          nativeButton={false}
          render={<Link to="/listings" />}
        >
          <ArrowLeftIcon />
          Back to listings
        </Button>

        <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
          <div className="flex flex-col gap-2">
            <h1 className="font-heading text-2xl font-bold tracking-tight sm:text-3xl">
              {property.title}
            </h1>
            <p className="flex items-center gap-1 text-muted-foreground">
              <MapPinIcon className="size-4" />
              {location || "Location not set"}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              {property.is_verified ? <VerifiedBadge /> : null}
              <Badge variant="outline">{property.property_type}</Badge>
              {property.status === "rented" ? <StatusBadge status="rented" /> : null}
            </div>
          </div>

          <div className="text-right">
            <p className="font-heading text-3xl font-bold text-primary tabular-nums">{priceLabel}</p>
            <p className="text-sm text-muted-foreground">per month</p>
          </div>
        </div>

        <PropertyImageGallery images={property.images} title={property.title} />

        <div className="mt-8 grid gap-8 md:grid-cols-3">
          <div className="md:col-span-2">
            <h2 className="font-heading text-lg font-semibold">About this property</h2>
            <p className="mt-2 whitespace-pre-line text-muted-foreground">
              {property.description || "No description provided."}
            </p>

            <div className="mt-6 grid grid-cols-3 gap-4">
              <Stat icon={BedDoubleIcon} label="Bedrooms" value={property.bedrooms ?? 0} />
              <Stat icon={BathIcon} label="Bathrooms" value={property.bathrooms ?? 0} />
              <Stat
                icon={RulerIcon}
                label="Area"
                value={property.area_sqm ? `${property.area_sqm} sqm` : "—"}
              />
            </div>
          </div>

          <div className="flex flex-col gap-4">
            <div className="rounded-xl border bg-card p-4">
              <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                Location
              </h3>
              <DetailRow label="City" value={property.city} />
              <DetailRow label="State / Province" value={property.stateprovince} />
              <DetailRow label="Country" value={property.country} />
            </div>

            <div className="relative overflow-hidden rounded-xl border bg-card p-4 shadow-sm">
              <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-linear-to-r from-primary via-brand to-primary" />
              <div className="mb-3 flex items-center gap-2 text-sm text-muted-foreground">
                <ShieldCheckIcon className="size-4 text-brand" />
                Verified &amp; safe to apply
              </div>

              {property.status === "rented" ? (
                <Badge variant="secondary" className="w-full justify-center py-2">
                  Currently rented
                </Badge>
              ) : alreadyInQueue ? (
                <Button
                  className="w-full"
                  variant="outline"
                  nativeButton={false}
                  render={<Link to="/queue" />}
                >
                  View my queue
                </Button>
              ) : (
                <Button
                  variant="brand"
                  className="hooy-shine h-10 w-full"
                  disabled={isApplying || !canJoin}
                  onClick={handleApply}
                >
                  {isApplying ? <Spinner /> : null}
                  {isAuthenticated ? "Join Queue" : "Sign in to Join Queue"}
                </Button>
              )}

              {!isAuthenticated ? (
                <p className="mt-2 text-center text-xs text-muted-foreground">
                  Free for tenants.{" "}
                  <Link
                    to="/auth/signup?role=tenant"
                    className="underline underline-offset-2 hover:text-foreground"
                  >
                    Create an account
                  </Link>{" "}
                  to secure your spot.
                </p>
              ) : null}
            </div>
          </div>
        </div>
      </section>
    </LandingLayout>
  );
}

function Stat({ icon: Icon, label, value }) {
  return (
    <div className="flex flex-col items-center gap-1 rounded-lg border p-3 text-center">
      <Icon className="size-5 text-muted-foreground" />
      <span className="text-sm font-semibold">{value}</span>
      <span className="text-xs text-muted-foreground">{label}</span>
    </div>
  );
}
