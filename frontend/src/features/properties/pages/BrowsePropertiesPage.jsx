import { useMemo } from "react";
import { StatusBadge } from "@/components/common/StatusBadge";
import { useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { EyeIcon } from "lucide-react";

import { useGetVerifiedPropertiesQuery } from "@/features/properties/api/propertiesApiSlice";
import { useGetMyQueuesQuery } from "@/features/queue/api/queueApiSlice";
import { usePermissions } from "@/hooks/usePermissions";
import { selectCurrentUser } from "@/features/auth/store/authSlice";
import { filterMyQueueEntries } from "@/utils/rentalQueue";
import { PropertyThumbnail } from "@/features/properties/components/PropertyImagesField";
import { setEditId } from "@/app/slices/commonSlice";
import { DataTable } from "@/components/common/DataTable";
import { ErrorAlert } from "@/components/error-alert";
import { RowMenuTrigger } from "@/components/common/RowMenuTrigger";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import { PageContainer } from "@/components/common/PageContainer";

export default function BrowsePropertiesPage() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const currentUser = useSelector(selectCurrentUser);
  const { canAccess } = usePermissions();
  const canApply = canAccess(["Submit Rental Request"]);
  const {
    data: properties = [],
    isLoading,
    isError,
  } = useGetVerifiedPropertiesQuery();
  const { data: myQueuesData } = useGetMyQueuesQuery(currentUser?.id, {
    skip: !canApply || !currentUser?.id,
  });

  const queuedPropertyIds = useMemo(() => {
    const entries = filterMyQueueEntries(myQueuesData?.queue, currentUser?.id);
    return new Set(entries.map((entry) => Number(entry.property_id)));
  }, [currentUser?.id, myQueuesData?.queue]);

  const rows = Array.isArray(properties) ? properties : [];

  const columns = useMemo(
    () => [
      {
        accessorKey: "title",
        header: "Property",
        enableHiding: false,
        cell: ({ row }) => {
          const property = row.original;
          return (
            <div className="flex items-center gap-3">
              <PropertyThumbnail
                images={property.images}
                alt={property.title}
                className="size-12"
              />
              <div className="flex flex-col">
                <span className="font-medium">{property.title}</span>
                <span className="text-xs text-muted-foreground">
                  {property.property_type || "—"}
                </span>
              </div>
            </div>
          );
        },
      },
      {
        accessorKey: "city",
        header: "City",
        cell: ({ row }) => row.original.city || "—",
      },
      {
        accessorKey: "price",
        header: "Rent",
        meta: {
          printValue: ({ price, currency }) =>
            price == null ? "—" : `${price} ${currency || "ETB"}`,
        },
        cell: ({ row }) => {
          const { price, currency } = row.original;
          if (price == null) return "—";
          return `${price} ${currency || "ETB"}`;
        },
      },
      {
        accessorKey: "bedrooms",
        header: "Beds",
        cell: ({ row }) => row.original.bedrooms ?? "—",
      },
      {
        accessorKey: "is_available",
        header: "Availability",
        meta: {
          printValue: (property) => {
            if (queuedPropertyIds.has(Number(property.id))) return "In your queue";
            if (property.status === "rented") return "Rented";
            return property.is_available ? "Available" : "Unavailable";
          },
        },
        cell: ({ row }) => {
          const property = row.original;
          const inMyQueue = queuedPropertyIds.has(Number(property.id));
          if (inMyQueue) {
            return <StatusBadge tone="info" label="In your queue" />;
          }
          if (property.status === "rented") {
            return <StatusBadge status="rented" />;
          }
          return (
            <StatusBadge
              tone={property.is_available ? "success" : "neutral"}
              label={property.is_available ? "Available" : "Unavailable"}
            />
          );
        },
      },
      {
        id: "actions",
        header: () => <span className="sr-only">Actions</span>,
        enableHiding: false,
        cell: ({ row }) => {
          const property = row.original;
          return (
            <div className="flex justify-end">
              <DropdownMenu>
                <RowMenuTrigger />
                <DropdownMenuContent align="end">
                  <DropdownMenuItem
                    onClick={() => {
                      dispatch(setEditId({ feature: "property", id: property.id }));
                      navigate("/properties/detail");
                    }}
                  >
                    <EyeIcon />
                    View & apply
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          );
        },
      },
    ],
    [dispatch, navigate, queuedPropertyIds]
  );

  if (isError) {
    return (
      <ErrorAlert
        title="Failed to load listings"
        description="We could not fetch verified properties. Please try again later."
      />
    );
  }

  return (
    <PageContainer variant="full">
      <div className="flex flex-col gap-1">
        <h1 className="text-h1">Browse Homes</h1>
        <p className="text-muted-foreground">
          Verified properties open for queue applications until rented.
        </p>
      </div>

      <DataTable
        columns={columns}
        data={rows}
        loading={isLoading}
        searchPlaceholder="Search verified homes..."
        emptyMessage="No verified properties available."
        printTitle="Browse Homes"
      />
    </PageContainer>
  );
}
