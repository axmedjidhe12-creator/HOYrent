import { useEffect, useMemo, useState } from "react";
import { plural } from "@/lib/plural";
import { StatusBadge } from "@/components/common/StatusBadge";
import { confirmAction } from "@/lib/confirm";
import { useSelector, useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import {
  ArrowLeftIcon,
  EyeIcon,
  ListOrderedIcon,
  MoreVerticalIcon,
} from "lucide-react";

import {
  useExpireQueueMutation,
  useGetMyQueuesQuery,
  useGetUserQueuesQuery,
  useGetPropertyQueueQuery,
  useLeaveQueueMutation,
} from "@/features/queue/api/queueApiSlice";
import { useGetPropertiesQuery } from "@/features/properties/api/propertiesApiSlice";
import { useGetUsersQuery } from "@/features/users/api/usersApiSlice";
import { usePermissions } from "@/hooks/usePermissions";
import { selectCurrentUser } from "@/features/auth/store/authSlice";
import { setEditId, selectEditId } from "@/app/slices/commonSlice";
import { DataTable } from "@/components/common/DataTable";
import { ErrorAlert } from "@/components/error-alert";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { PageContainer } from "@/components/common/PageContainer";
import { ContentPanel } from "@/components/common/ContentPanel";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  MAX_TENANT_QUEUE_ENTRIES,
  filterMyQueueEntries,
  isActiveTenantQueueStatus,
  isTenantApplicant as checkTenantApplicant,
} from "@/utils/rentalQueue";

function formatPropertyLabel(property) {
  if (!property) return "";
  return [property.title, property.city].filter(Boolean).join(" · ");
}

function formatQueueEntryLabel(entry) {
  if (!entry) return "";
  const title =
    entry.RequestProperty?.title || `Property #${entry.property_id}`;
  return `${title} · #${entry.queue_position}`;
}

function formatUserLabel(user) {
  if (!user) return "";
  return (
    [user.first_name, user.last_name].filter(Boolean).join(" ") ||
    user.username ||
    user.email ||
    `User #${user.id}`
  );
}

function buildTenantColumns({ dispatch, navigate, isLeaving, onLeave }) {
  return [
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
    {
      accessorKey: "queue_position",
      header: "Position",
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
    },
    {
      id: "actions",
      header: () => <span className="sr-only">Actions</span>,
      enableHiding: false,
      cell: ({ row }) => {
        const request = row.original;
        const active = isActiveTenantQueueStatus(request.status);
        return (
          <div className="flex justify-end">
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button variant="ghost" size="icon-sm">
                    <MoreVerticalIcon />
                    <span className="sr-only">Open menu</span>
                  </Button>
                }
              />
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
                {active ? (
                  <DropdownMenuItem
                    variant="destructive"
                    disabled={isLeaving}
                    onClick={() => onLeave(request)}
                  >
                    Leave queue
                  </DropdownMenuItem>
                ) : null}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        );
      },
    },
  ];
}

function buildUserQueueColumns() {
  return [
    {
      accessorKey: "RequestProperty.title",
      header: "Property",
      enableHiding: false,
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
    {
      accessorKey: "queue_position",
      header: "Position",
      cell: ({ row }) => `#${row.original.queue_position}`,
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => (
        <StatusBadge status={row.original.status} />
      ),
    },
    {
      accessorKey: "expires_at",
      header: "Expires",
      cell: ({ row }) =>
        row.original.expires_at
          ? new Date(row.original.expires_at).toLocaleString()
          : "—",
    },
  ];
}

function buildAdminColumns() {
  return [
    {
      accessorKey: "queue_position",
      header: "Position",
      meta: { printValue: (row) => `#${row.queue_position}` },
      cell: ({ row }) => `#${row.original.queue_position}`,
    },
    {
      accessorKey: "RequestTenant",
      header: "Tenant",
      meta: {
        printValue: (row) => {
          const tenant = row.RequestTenant;
          return `${tenant?.first_name ?? ""} ${tenant?.last_name ?? ""}`.trim() || "—";
        },
      },
      cell: ({ row }) => {
        const tenant = row.original.RequestTenant;
        return (
          `${tenant?.first_name ?? ""} ${tenant?.last_name ?? ""}`.trim() || "—"
        );
      },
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
    },
  ];
}

export default function QueuePage() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const currentUser = useSelector(selectCurrentUser);
  const propertyIdFromStore = useSelector(selectEditId("property"));
  const { canAccess, isSuperAdmin } = usePermissions();

  const isTenantOnly = checkTenantApplicant(canAccess, isSuperAdmin);
  const canManage = canAccess(["Manage Rental Queue"]);
  const canViewFullPropertyQueue =
    isSuperAdmin ||
    canManage ||
    (canAccess(["View Queue", "View Properties"]) &&
      !isTenantOnly);

  const [selectedQueuePropertyId, setSelectedQueuePropertyId] = useState("");
  const [selectedUserId, setSelectedUserId] = useState("");
  const [selectedAdminPropertyId, setSelectedAdminPropertyId] = useState(
    propertyIdFromStore ? String(propertyIdFromStore) : ""
  );

  const {
    data: myQueuesData,
    isLoading: myQueuesLoading,
    isError: myQueuesError,
  } = useGetMyQueuesQuery(currentUser?.id, {
    skip: !currentUser?.id || !isTenantOnly,
  });

  const { data: users = [], isLoading: usersLoading } = useGetUsersQuery(
    undefined,
    { skip: !isSuperAdmin }
  );

  const { data: userQueuesData, isLoading: userQueuesLoading } =
    useGetUserQueuesQuery(selectedUserId, {
      skip: !isSuperAdmin || !selectedUserId,
    });

  const { data: properties = [], isLoading: propertiesLoading } =
    useGetPropertiesQuery(undefined, {
      skip: !canViewFullPropertyQueue,
    });

  const adminPropertyId = selectedAdminPropertyId || propertyIdFromStore;

  const {
    data: queueData,
    isLoading: queueLoading,
    isError: queueError,
  } = useGetPropertyQueueQuery(adminPropertyId, {
    skip: !adminPropertyId || !canViewFullPropertyQueue,
  });

  const [leaveQueue, { isLoading: isLeaving }] = useLeaveQueueMutation();
  const [expireQueue, { isLoading: isExpiring }] = useExpireQueueMutation();

  const myQueueRows = useMemo(
    () => filterMyQueueEntries(myQueuesData?.queue, currentUser?.id),
    [currentUser?.id, myQueuesData?.queue]
  );

  const queueLimit = myQueuesData?.max ?? MAX_TENANT_QUEUE_ENTRIES;

  const userQueueRows = useMemo(() => {
    const rows = Array.isArray(userQueuesData?.queue) ? userQueuesData.queue : [];
    return rows.filter((entry) => isActiveTenantQueueStatus(entry.status));
  }, [userQueuesData?.queue]);

  const queueRows = Array.isArray(queueData?.queue) ? queueData.queue : [];

  const selectedQueueEntry = useMemo(
    () =>
      myQueueRows.find(
        (entry) => String(entry.property_id) === String(selectedQueuePropertyId)
      ) ?? null,
    [myQueueRows, selectedQueuePropertyId]
  );

  useEffect(() => {
    if (!myQueueRows.length) {
      setSelectedQueuePropertyId("");
      return;
    }
    const stillSelected = myQueueRows.some(
      (entry) => String(entry.property_id) === String(selectedQueuePropertyId)
    );
    if (!stillSelected) {
      setSelectedQueuePropertyId(String(myQueueRows[0].property_id));
    }
  }, [myQueueRows, selectedQueuePropertyId]);

  useEffect(() => {
    if (propertyIdFromStore && !selectedAdminPropertyId) {
      setSelectedAdminPropertyId(String(propertyIdFromStore));
    }
  }, [propertyIdFromStore, selectedAdminPropertyId]);

  const handleLeave = async (request) => {
    const title = request?.RequestProperty?.title;
    const confirmed = await confirmAction({
      title: "Leave this queue?",
      description: title
        ? `You will lose your place in the queue for ${title}.`
        : "You will lose your place in it.",
      action: "Leave queue",
    });
    if (!confirmed) return;

    const payload = request?.property_id
      ? { _property_id: request.property_id }
      : { _property_id: selectedQueuePropertyId };

    try {
      const result = await leaveQueue(payload).unwrap();
      if (result?.error) {
        toast.error("Could not leave queue", { description: result?.message });
        return;
      }
      toast.success(result?.message || "Left the queue");
    } catch (err) {
      toast.error("Could not leave queue", {
        description: err?.data?.message || err?.message || "Please try again.",
      });
    }
  };

  const handleExpire = async () => {
    try {
      const result = await expireQueue({ _property_id: adminPropertyId }).unwrap();
      if (result?.error) {
        toast.error("Could not process expirations", {
          description: result?.message,
        });
        return;
      }
      toast.success(result?.message || "Expired entries processed");
    } catch (err) {
      toast.error("Could not process expirations", {
        description: err?.data?.message || err?.message || "Please try again.",
      });
    }
  };

  const tenantColumns = useMemo(
    () =>
      buildTenantColumns({
        dispatch,
        navigate,
        isLeaving,
        onLeave: handleLeave,
      }),
    [dispatch, isLeaving, navigate]
  );

  const adminColumns = useMemo(() => buildAdminColumns(), []);
  const userQueueColumns = useMemo(() => buildUserQueueColumns(), []);

  if (isTenantOnly) {
    if (myQueuesError || myQueuesData?.error) {
      return (
        <ErrorAlert
          title="Failed to load your queue"
          description={
            myQueuesData?.message ||
            "We could not fetch your queue entries. Please try again later."
          }
        />
      );
    }

    return (
      <PageContainer variant="full">
        <div className="flex flex-col gap-1">
          <h1 className="text-h1">My Queue</h1>
          <p className="text-muted-foreground">
            Only your active queue entries are shown here. You can join up to{" "}
            {plural(queueLimit, "property", "properties")} at a time.
          </p>
        </div>

        <ContentPanel title="Queue Summary">
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <div className="flex items-center gap-2">
              <ListOrderedIcon className="size-4 text-muted-foreground" />
              <span>
                <strong>{myQueueRows.length}</strong> of{" "}
                <strong>{queueLimit}</strong> slots used
              </span>
            </div>
            {myQueueRows.length < queueLimit ? (
              <Button variant="outline" size="sm" onClick={() => navigate("/browse")}>
                Browse homes
              </Button>
            ) : null}
          </div>
        </ContentPanel>

        {myQueueRows.length > 0 ? (
          <ContentPanel title="Selected Property">
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-2 sm:max-w-md">
                <Label htmlFor="queue-property-select">Your queued property</Label>
                <Select
                  value={selectedQueuePropertyId || null}
                  onValueChange={setSelectedQueuePropertyId}
                >
                  <SelectTrigger id="queue-property-select" className="w-full">
                    <SelectValue placeholder="Select a property">
                      {selectedQueueEntry
                        ? formatQueueEntryLabel(selectedQueueEntry)
                        : undefined}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {myQueueRows.map((entry) => (
                      <SelectItem
                        key={entry.id}
                        value={String(entry.property_id)}
                      >
                        {entry.RequestProperty?.title || `Property #${entry.property_id}`}
                        {" · "}#{entry.queue_position}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {selectedQueueEntry ? (
                <div className="flex flex-col overflow-hidden rounded-lg border sm:flex-row">
                  <div className="flex flex-col justify-center bg-secondary px-6 py-4 text-secondary-foreground sm:min-w-44">
                    <span className="text-sm">Your position</span>
                    <span className="text-stat tabular-nums">#{selectedQueueEntry.queue_position}</span>
                  </div>
                  <div className="flex flex-1 flex-wrap items-center gap-4 p-4">
                  <div className="flex flex-col gap-1">
                    <span className="font-medium">
                      {selectedQueueEntry.RequestProperty?.title || "—"}
                    </span>
                    <span className="text-sm text-muted-foreground">
                      {selectedQueueEntry.RequestProperty?.city || "—"}
                    </span>
                  </div>
                  <StatusBadge status={selectedQueueEntry.status} />
                  <span className="text-sm text-muted-foreground">
                    Expires{" "}
                    {selectedQueueEntry.expires_at
                      ? new Date(selectedQueueEntry.expires_at).toLocaleString()
                      : "—"}
                  </span>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        dispatch(
                          setEditId({
                            feature: "property",
                            id: selectedQueueEntry.property_id,
                          })
                        );
                        navigate("/properties/detail");
                      }}
                    >
                      <EyeIcon />
                      View property
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={isLeaving}
                      onClick={() => handleLeave(selectedQueueEntry)}
                    >
                      {isLeaving ? <Spinner /> : "Leave queue"}
                    </Button>
                  </div>
                  </div>
                </div>
              ) : null}
            </div>
          </ContentPanel>
        ) : null}

        <DataTable
          columns={tenantColumns}
          data={myQueueRows}
          loading={myQueuesLoading}
          searchPlaceholder="Search your queue..."
          emptyMessage="You are not in any property queues yet."
          printTitle="My Rental Queue"
          collapseOnMobile
          toolbar={
            <Button variant="outline" onClick={() => navigate("/browse")}>
              Browse homes
            </Button>
          }
        />
      </PageContainer>
    );
  }

  if (isSuperAdmin) {
    const selectedUser = users.find(
      (user) => String(user.id) === String(selectedUserId)
    );
    const selectedProperty = properties.find(
      (property) => String(property.id) === String(adminPropertyId)
    );

    return (
      <PageContainer variant="full">
        <div className="flex flex-col gap-1">
          <h1 className="text-h1">Rental Queue</h1>
          <p className="text-muted-foreground">
            View any user&apos;s queue entries or inspect a property&apos;s full queue.
          </p>
        </div>

        <ContentPanel title="View by user">
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-2 sm:max-w-md">
              <Label htmlFor="queue-user-select">Select user</Label>
              <Select
                value={selectedUserId || null}
                onValueChange={setSelectedUserId}
                disabled={usersLoading}
              >
                <SelectTrigger id="queue-user-select" className="w-full">
                  <SelectValue placeholder="Choose a user">
                    {selectedUser ? formatUserLabel(selectedUser) : undefined}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent className="max-h-72">
                  {users.map((user) => (
                    <SelectItem key={user.id} value={String(user.id)}>
                      {[user.first_name, user.last_name].filter(Boolean).join(" ") ||
                        user.username ||
                        user.email}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {selectedUser ? (
              <p className="text-sm text-muted-foreground">
                Showing queue for{" "}
                <strong>
                  {[selectedUser.first_name, selectedUser.last_name]
                    .filter(Boolean)
                    .join(" ") || selectedUser.username}
                </strong>
              </p>
            ) : null}

            <DataTable
              columns={userQueueColumns}
              data={userQueueRows}
              loading={userQueuesLoading}
              searchPlaceholder="Search user queue..."
              emptyMessage={
                selectedUserId
                  ? "This user has no active queue entries."
                  : "Select a user to view their queue."
              }
              printTitle="User Rental Queue"
              enablePrint={Boolean(selectedUserId)}
            />
          </div>
        </ContentPanel>

        <ContentPanel title="View by property">
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-2 sm:max-w-md">
              <Label htmlFor="queue-admin-property-select">Select property</Label>
              <Select
                value={adminPropertyId ? String(adminPropertyId) : null}
                onValueChange={(value) => {
                  setSelectedAdminPropertyId(value);
                  dispatch(setEditId({ feature: "property", id: Number(value) }));
                }}
                disabled={propertiesLoading}
              >
                <SelectTrigger id="queue-admin-property-select" className="w-full">
                  <SelectValue placeholder="Choose a property">
                    {selectedProperty
                      ? formatPropertyLabel(selectedProperty)
                      : undefined}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent className="max-h-72">
                  {properties.map((property) => (
                    <SelectItem key={property.id} value={String(property.id)}>
                      {formatPropertyLabel(property)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {selectedProperty ? (
              <p className="text-sm text-muted-foreground">
                Full queue for <strong>{selectedProperty.title}</strong>
              </p>
            ) : null}

            <DataTable
              columns={adminColumns}
              data={queueRows}
              loading={queueLoading}
              searchPlaceholder="Search queue..."
              emptyMessage={
                adminPropertyId
                  ? "Queue is empty."
                  : "Select a property to view its queue."
              }
              printTitle={
                selectedProperty?.title
                  ? `Queue - ${selectedProperty.title}`
                  : "Rental Queue"
              }
              enablePrint={Boolean(adminPropertyId)}
              toolbar={
                adminPropertyId ? (
                  <Button
                    variant="outline"
                    disabled={isExpiring}
                    onClick={handleExpire}
                  >
                    {isExpiring ? <Spinner /> : "Process expirations"}
                  </Button>
                ) : null
              }
            />
          </div>
        </ContentPanel>
      </PageContainer>
    );
  }

  if (!canViewFullPropertyQueue) {
    return (
      <PageContainer variant="narrow">
        <ErrorAlert
          title="Access denied"
          description="You do not have permission to view rental queues."
        />
      </PageContainer>
    );
  }

  const selectedProperty = properties.find(
    (property) => String(property.id) === String(adminPropertyId)
  );

  if (!adminPropertyId) {
    return (
      <PageContainer variant="full">
        <div className="flex flex-col gap-1">
          <h1 className="text-h1">Rental Queue</h1>
          <p className="text-muted-foreground">
            Select a property to view everyone in its queue.
          </p>
        </div>

        <ContentPanel title="Select property">
          <div className="flex flex-col gap-2 sm:max-w-md">
            <Label htmlFor="queue-property-admin-select">Property</Label>
            <Select
              value={null}
              onValueChange={(value) => {
                setSelectedAdminPropertyId(value);
                dispatch(setEditId({ feature: "property", id: Number(value) }));
              }}
              disabled={propertiesLoading}
            >
              <SelectTrigger id="queue-property-admin-select" className="w-full">
                <SelectValue placeholder="Choose a property" />
              </SelectTrigger>
              <SelectContent className="max-h-72">
                {properties.map((property) => (
                  <SelectItem key={property.id} value={String(property.id)}>
                    {formatPropertyLabel(property)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </ContentPanel>
      </PageContainer>
    );
  }

  if (queueError) {
    return (
      <ErrorAlert
        title="Failed to load queue"
        description="We could not fetch the property queue. Please try again later."
      />
    );
  }

  return (
    <PageContainer variant="full">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="text-h1">Rental Queue</h1>
          <p className="text-muted-foreground">
            {selectedProperty?.title
              ? `Queue for ${selectedProperty.title}`
              : "Transparent first-come queue for this property."}
          </p>
        </div>
        <Button variant="outline" onClick={() => navigate("/properties/detail")}>
          <ArrowLeftIcon />
          Back to property
        </Button>
      </div>

      <ContentPanel title="Select property">
        <div className="flex flex-col gap-2 sm:max-w-md">
          <Label htmlFor="queue-landlord-property-select">Property</Label>
          <Select
            value={String(adminPropertyId)}
            onValueChange={(value) => {
              setSelectedAdminPropertyId(value);
              dispatch(setEditId({ feature: "property", id: Number(value) }));
            }}
            disabled={propertiesLoading}
          >
            <SelectTrigger id="queue-landlord-property-select" className="w-full">
              <SelectValue placeholder="Choose a property">
                {selectedProperty ? formatPropertyLabel(selectedProperty) : undefined}
              </SelectValue>
            </SelectTrigger>
            <SelectContent className="max-h-72">
              {properties.map((property) => (
                <SelectItem key={property.id} value={String(property.id)}>
                  {formatPropertyLabel(property)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </ContentPanel>

      <DataTable
        columns={adminColumns}
        data={queueRows}
        loading={queueLoading}
        searchPlaceholder="Search queue..."
        emptyMessage="Queue is empty."
        printTitle={
          selectedProperty?.title ? `Queue - ${selectedProperty.title}` : "Rental Queue"
        }
        toolbar={
          canManage ? (
            <Button variant="outline" disabled={isExpiring} onClick={handleExpire}>
              {isExpiring ? <Spinner /> : "Process expirations"}
            </Button>
          ) : null
        }
      />
    </PageContainer>
  );
}
