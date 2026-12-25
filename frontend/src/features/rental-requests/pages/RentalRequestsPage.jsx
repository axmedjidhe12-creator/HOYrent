import { useMemo } from "react";
import { StatusBadge } from "@/components/common/StatusBadge";
import { confirmAction } from "@/lib/confirm";
import { useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "sonner";
import { RowMenuTrigger } from "@/components/common/RowMenuTrigger";
import {
  CheckIcon,
  EyeIcon,
  XIcon,
} from "lucide-react";

import {
  useGetRentalRequestsQuery,
  useHideRentalRequestMutation,
  useUpdateRentalRequestStatusMutation,
} from "@/features/rental-requests/api/rentalRequestsApiSlice";
import { usePermissions } from "@/hooks/usePermissions";
import { setEditId } from "@/app/slices/commonSlice";
import { DataTable } from "@/components/common/DataTable";
import { ErrorAlert } from "@/components/error-alert";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { PageContainer } from "@/components/common/PageContainer";
import { selectCurrentUser } from "@/features/auth/store/authSlice";
import { isActiveTenantQueueStatus } from "@/utils/rentalQueue";

const MAX_QUEUE_ENTRIES = 5;

export default function RentalRequestsPage() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const currentUser = useSelector(selectCurrentUser);
  const { data: requestsData, isLoading, isError } = useGetRentalRequestsQuery();
  const [updateStatus] = useUpdateRentalRequestStatusMutation();
  const [hideRequest] = useHideRentalRequestMutation();
  const { canAccess, isSuperAdmin } = usePermissions();

  const canManageAll =
    isSuperAdmin ||
    canAccess(["Manage Rental Queue", "Manage Verifications", "Manage Clients"]);
  const isLandlordView =
    !canManageAll &&
    canAccess(["Add Properties", "Edit Properties", "View Own Properties", "Edit Own Properties", "View Own Requests"]);
  const isTenantView =
    !canManageAll && !isLandlordView && canAccess(["Submit Rental Request"]);

  const access = {
    view: canAccess([
      "View Rental Requests",
      "Submit Rental Request",
      "Manage Rental Queue",
      "View Queue",
      "View Own Requests",
    ]),
    manage: canAccess(["Manage Rental Queue", "View Rental Requests"]),
    cancel: canAccess(["Submit Rental Request", "Manage Rental Queue"]),
  };

  const currentUserId = currentUser?.id;
  const rows = useMemo(() => {
    const requests = Array.isArray(requestsData) ? requestsData : [];
    if (!isTenantView || !currentUserId) return requests;
    return requests.filter(
      (request) => Number(request.tenant_id) === Number(currentUserId)
    );
  }, [currentUserId, isTenantView, requestsData]);

  const activeQueueCount = useMemo(
    () =>
      rows.filter((request) => isActiveTenantQueueStatus(request.status)).length,
    [rows]
  );

  const handleStatus = async (id, status) => {
    try {
      const result = await updateStatus({ id, _status: status }).unwrap();
      if (result?.error) {
        toast.error("Could not update request", { description: result?.message });
        return;
      }
      toast.success(result?.message || "Request updated");
    } catch (err) {
      toast.error("Could not update request", {
        description: err?.data?.message || err?.message || "Please try again.",
      });
    }
  };

  // Off the tenant's own list only, after asking. A request still in the queue is cancelled first.
  const handleHide = async (request) => {
    const agreed = await confirmAction({
      title: "Remove from your list?",
      description: "It will no longer show in your rental requests.",
      action: "Remove",
    });
    if (!agreed) return;
    try {
      const result = await hideRequest(request.id).unwrap();
      if (result?.error) {
        toast.error("Could not remove request", { description: result?.message });
        return;
      }
      toast.success(result?.message || "Removed from your list");
    } catch (err) {
      toast.error("Could not remove request", {
        description: err?.data?.message || err?.message || "Please try again.",
      });
    }
  };

  const columns = useMemo(() => {
    const baseColumns = [
      {
        accessorKey: "RequestProperty.title",
        header: "Property",
        enableHiding: false,
        meta: {
          printValue: (row) => {
            const property = row.RequestProperty;
            return [property?.title, property?.city].filter(Boolean).join(" · ") || "—";
          },
        },
        cell: ({ row }) => {
          const property = row.original.RequestProperty;
          return (
            <div className="flex flex-col">
              <span className="font-medium">{property?.title || "—"}</span>
              <span className="text-xs text-muted-foreground">
                {property?.city || "—"}
              </span>
            </div>
          );
        },
      },
    ];

    if (!isTenantView) {
      baseColumns.push({
        accessorKey: "RequestTenant",
        header: "Tenant",
        meta: {
          printValue: (row) => {
            const tenant = row.RequestTenant;
            const name = `${tenant?.first_name ?? ""} ${tenant?.last_name ?? ""}`.trim();
            return [name, tenant?.email, tenant?.phone].filter(Boolean).join(" · ") || "—";
          },
        },
        cell: ({ row }) => {
          const tenant = row.original.RequestTenant;
          return (
            <div className="flex flex-col">
              <span>
                {`${tenant?.first_name ?? ""} ${tenant?.last_name ?? ""}`.trim() || "—"}
              </span>
              <span className="text-xs text-muted-foreground">
                {tenant?.email || tenant?.phone || "—"}
              </span>
            </div>
          );
        },
      });
    }

    baseColumns.push(
      {
        accessorKey: "queue_position",
        header: "Queue #",
        meta: { printValue: (row) => `#${row.queue_position}` },
        cell: ({ row }) => `#${row.original.queue_position}`,
      },
      {
        accessorKey: "status",
        header: "Status",
        meta: { printValue: (row) => row.status },
        cell: ({ row }) => (
          <StatusBadge status={row.original.status} />
        ),
      },
      {
        accessorKey: "expires_at",
        header: "Expires",
        meta: {
          printValue: (row) =>
            row.expires_at ? new Date(row.expires_at).toLocaleString() : "—",
        },
        cell: ({ row }) =>
          row.original.expires_at
            ? new Date(row.original.expires_at).toLocaleString()
            : "—",
      }
    );

    if (access.view || access.manage || access.cancel) {
      baseColumns.push({
        id: "actions",
        header: () => <span className="sr-only">Actions</span>,
        enableHiding: false,
        cell: ({ row }) => {
          const request = row.original;
          const active = ["pending", "under_review"].includes(request.status);
          const removable =
            isTenantView && !active && Number(request.tenant_id) === Number(currentUserId);
          return (
            <div className="flex items-center justify-end gap-1">
              {removable ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="size-8 text-muted-foreground"
                  aria-label="Remove from your list"
                  title="Remove from your list"
                  onClick={() => handleHide(request)}
                >
                  <XIcon className="size-4" />
                </Button>
              ) : null}
              <DropdownMenu>
                <RowMenuTrigger />
                <DropdownMenuContent align="end">
                  {request.RequestProperty?.id ? (
                    <DropdownMenuItem
                      onClick={() => {
                        dispatch(
                          setEditId({
                            feature: "property",
                            id: request.RequestProperty.id,
                          })
                        );
                        navigate("/properties/detail");
                      }}
                    >
                      <EyeIcon />
                      View property
                    </DropdownMenuItem>
                  ) : null}
                  {access.manage && active ? (
                    <>
                      <DropdownMenuItem
                        onClick={() => handleStatus(request.id, "under_review")}
                      >
                        Mark under review
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => handleStatus(request.id, "accepted")}
                      >
                        <CheckIcon />
                        Accept
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        variant="destructive"
                        onClick={async () =>
                          (await confirmAction({
                            title: "Reject this request?",
                            action: "Reject",
                          })) && handleStatus(request.id, "rejected")
                        }
                      >
                        <XIcon />
                        Reject
                      </DropdownMenuItem>
                    </>
                  ) : null}
                  {access.cancel && active ? (
                    <>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        variant="destructive"
                        onClick={async () =>
                          (await confirmAction({
                            title: "Cancel this request?",
                            action: "Cancel request",
                          })) && handleStatus(request.id, "cancelled")
                        }
                      >
                        Cancel request
                      </DropdownMenuItem>
                    </>
                  ) : null}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          );
        },
      });
    }

    return baseColumns;
  }, [access.cancel, access.manage, access.view, currentUserId, dispatch, isTenantView, navigate]);

  if (isError || requestsData?.error) {
    return (
      <ErrorAlert
        title="Failed to load rental requests"
        description={
          requestsData?.message ||
          "We could not fetch rental requests. Please try again later."
        }
      />
    );
  }

  return (
    <PageContainer variant="full">
      <div className="flex flex-col gap-1">
        <h1 className="text-h1">Rental Requests</h1>
        <p className="text-muted-foreground">
          {isTenantView
            ? `Your rental applications and queue positions (${activeQueueCount}/${MAX_QUEUE_ENTRIES} active).`
            : isLandlordView
              ? "Applications submitted for your properties."
              : "Track applications, queue positions, and request outcomes."}
        </p>
      </div>

      <DataTable
        columns={columns}
        data={rows}
        loading={isLoading}
        searchPlaceholder="Search requests..."
        emptyMessage="No rental requests found."
        printTitle="Rental Requests"
        collapseOnMobile
        toolbar={
          <>
            {isTenantView ? (
              <Button variant="outline" onClick={() => navigate("/queue")}>
                My queue
              </Button>
            ) : null}
            {canAccess(["View Verified Properties", "View Properties"]) ? (
              <Button variant="outline" onClick={() => navigate("/browse")}>
                Browse homes
              </Button>
            ) : null}
          </>
        }
      />
    </PageContainer>
  );
}
