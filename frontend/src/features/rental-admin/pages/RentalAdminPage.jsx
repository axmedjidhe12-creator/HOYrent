import { useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import {
  Building2Icon,
  ClipboardCheckIcon,
  HomeIcon,
  ListOrderedIcon,
  UsersIcon,
} from "lucide-react";

import {
  useGetPendingVerificationsQuery,
  useGetRentalAdminDashboardQuery,
} from "@/features/rental-admin/api/rentalAdminApiSlice";
import { usePermissions } from "@/hooks/usePermissions";
import { setEditId } from "@/app/slices/commonSlice";
import { ErrorAlert } from "@/components/error-alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { PageContainer } from "@/components/common/PageContainer";
import { ContentPanel } from "@/components/common/ContentPanel";

function StatCard({ title, value, icon: Icon, hint }) {
  return (
    <div className="flex flex-col gap-2 rounded-lg border p-4">
      <div className="flex items-center justify-between">
        <span className="text-sm text-muted-foreground">{title}</span>
        {Icon ? <Icon className="size-4 text-muted-foreground" /> : null}
      </div>
      <div className="text-2xl font-semibold tracking-tight">{value ?? "—"}</div>
      {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

export default function RentalAdminPage() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { canAccess } = usePermissions();
  const canVerify = canAccess([
    "Manage Verifications",
    "Verify Landlords",
    "Verify Properties",
    "View Admin Dashboard",
  ]);

  const {
    data: dashboard,
    isLoading,
    isError,
  } = useGetRentalAdminDashboardQuery();

  const {
    data: pending,
    isLoading: pendingLoading,
  } = useGetPendingVerificationsQuery(undefined, { skip: !canVerify });

  if (isError) {
    return (
      <ErrorAlert
        title="Failed to load admin dashboard"
        description="We could not fetch rental administration metrics."
      />
    );
  }

  if (isLoading) {
    return (
      <PageContainer variant="full">
        <div className="flex justify-center py-12">
          <Spinner />
        </div>
      </PageContainer>
    );
  }

  const landlords = pending?.landlords || [];
  const properties = pending?.properties || [];

  return (
    <PageContainer variant="full">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">
          Rental Administration
        </h1>
        <p className="text-muted-foreground">
          Monitor verifications, listings, and active queues.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Pending landlords"
          value={dashboard?.landlords?.pending}
          icon={Building2Icon}
          hint={`${dashboard?.landlords?.verified ?? 0} verified`}
        />
        <StatCard
          title="Pending properties"
          value={dashboard?.properties?.pending}
          icon={HomeIcon}
          hint={`${dashboard?.properties?.active ?? 0} active`}
        />
        <StatCard
          title="Active queue"
          value={dashboard?.queue?.active}
          icon={ListOrderedIcon}
          hint={`${dashboard?.properties?.rented ?? 0} rented`}
        />
        <StatCard
          title="Users"
          value={dashboard?.users?.total}
          icon={UsersIcon}
        />
      </div>

      {canVerify ? (
        <div className="grid gap-6 lg:grid-cols-2">
          <ContentPanel title="Pending landlord verifications">
            {pendingLoading ? (
              <div className="flex justify-center py-6">
                <Spinner />
              </div>
            ) : landlords.length === 0 ? (
              <p className="text-sm text-muted-foreground">No pending landlords.</p>
            ) : (
              <div className="flex flex-col gap-3">
                {landlords.map((landlord) => {
                  const user = landlord.LandlordUser;
                  return (
                    <div
                      key={landlord.id}
                      className="flex items-center justify-between gap-3 border-b py-2 last:border-b-0"
                    >
                      <div className="flex flex-col">
                        <span className="font-medium">
                          {landlord.business_name ||
                            `${user?.first_name ?? ""} ${user?.last_name ?? ""}`.trim()}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {user?.email || landlord.national_id || "—"}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant="secondary">pending</Badge>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            dispatch(
                              setEditId({ feature: "landlord", id: landlord.id })
                            );
                            navigate("/landlords/detail");
                          }}
                        >
                          <ClipboardCheckIcon />
                          Review
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </ContentPanel>

          <ContentPanel title="Pending property verifications">
            {pendingLoading ? (
              <div className="flex justify-center py-6">
                <Spinner />
              </div>
            ) : properties.length === 0 ? (
              <p className="text-sm text-muted-foreground">No pending properties.</p>
            ) : (
              <div className="flex flex-col gap-3">
                {properties.map((property) => (
                  <div
                    key={property.id}
                    className="flex items-center justify-between gap-3 border-b py-2 last:border-b-0"
                  >
                    <div className="flex flex-col">
                      <span className="font-medium">{property.title}</span>
                      <span className="text-xs text-muted-foreground">
                        {property.city || property.property_type || "—"}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="secondary">pending</Badge>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          dispatch(
                            setEditId({ feature: "property", id: property.id })
                          );
                          navigate("/properties/detail");
                        }}
                      >
                        <ClipboardCheckIcon />
                        Review
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </ContentPanel>
        </div>
      ) : null}
    </PageContainer>
  );
}
