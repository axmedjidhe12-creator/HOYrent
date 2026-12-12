import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { toast } from "sonner";
import {
  EyeIcon,
  MoreVerticalIcon,
  PencilIcon,
  PlusIcon,
  Trash2Icon,
} from "lucide-react";

import {
  useDeletePropertyMutation,
  useGetPropertiesQuery,
} from "@/features/properties/api/propertiesApiSlice";
import { PropertyThumbnail } from "@/features/properties/components/PropertyImagesField";
import { usePermissions } from "@/hooks/usePermissions";
import { setEditId } from "@/app/slices/commonSlice";
import { DataTable } from "@/components/common/DataTable";
import { ErrorAlert } from "@/components/error-alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Spinner } from "@/components/ui/spinner";
import { PageContainer } from "@/components/common/PageContainer";

function statusVariant(status) {
  if (status === "active") return "default";
  if (status === "rented") return "secondary";
  if (status === "inactive") return "destructive";
  return "outline";
}

export default function PropertiesPage() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { data: properties = [], isLoading, isError } = useGetPropertiesQuery();
  const [deleteProperty, { isLoading: isDeleting }] = useDeletePropertyMutation();
  const { canAccess, isSuperAdmin } = usePermissions();

  const isLandlordView =
    !isSuperAdmin &&
    !canAccess(["Verify Properties", "Manage Verifications", "Manage Clients"]) &&
    canAccess(["Add Properties", "Edit Properties"]);

  const access = {
    add: canAccess(["Add Properties"]),
    edit: canAccess(["Edit Properties", "Add Properties"]),
    delete: canAccess(["Delete Properties", "Edit Properties"]),
    view: canAccess([
      "View Properties",
      "Add Properties",
      "Edit Properties",
      "Verify Properties",
    ]),
  };

  const [propertyToDelete, setPropertyToDelete] = useState(null);
  const rows = Array.isArray(properties) ? properties : [];

  const handleDelete = async () => {
    if (!propertyToDelete) return;
    try {
      const result = await deleteProperty({ id: propertyToDelete.id }).unwrap();
      if (result?.error || result?.message !== "Successfully Deleted") {
        toast.error("Could not delete property", {
          description: result?.message || "Please try again.",
        });
        return;
      }
      toast.success("Property deleted successfully");
      setPropertyToDelete(null);
    } catch (err) {
      toast.error("Could not delete property", {
        description: err?.data?.message || err?.message || "Please try again.",
      });
    }
  };

  const columns = useMemo(() => {
    const baseColumns = [
      {
        accessorKey: "title",
        header: "Property",
        enableHiding: false,
        meta: {
          printValue: (row) =>
            [row.title, row.property_type, row.city].filter(Boolean).join(" · "),
        },
        cell: ({ row }) => {
          const property = row.original;
          const imageCount = Array.isArray(property.images)
            ? property.images.length
            : 0;
          return (
            <div className="flex items-center gap-3">
              <PropertyThumbnail images={property.images} alt={property.title} />
              <div className="flex flex-col">
                <span className="font-medium">{property.title}</span>
                <span className="text-xs text-muted-foreground">
                  {property.property_type || "—"}
                  {imageCount > 0 ? ` · ${imageCount} photo${imageCount > 1 ? "s" : ""}` : ""}
                </span>
              </div>
            </div>
          );
        },
      },
      {
        accessorKey: "city",
        header: "City",
        enableHiding: true,
        cell: ({ row }) => row.original.city || "—",
      },
      {
        accessorKey: "price",
        header: "Rent",
        enableHiding: true,
        meta: {
          printValue: (row) =>
            row.price != null ? `${row.price} ${row.currency || "ETB"}` : "—",
        },
        cell: ({ row }) => {
          const { price, currency } = row.original;
          if (price == null) return "—";
          return `${price} ${currency || "ETB"}`;
        },
      },
      {
        accessorKey: "status",
        header: "Status",
        enableHiding: true,
        meta: {
          printValue: (row) =>
            [row.status, row.is_verified ? "verified" : "unverified"]
              .filter(Boolean)
              .join(" · "),
        },
        cell: ({ row }) => (
          <div className="flex flex-wrap gap-1">
            <Badge variant={statusVariant(row.original.status)}>
              {row.original.status}
            </Badge>
            {row.original.is_verified ? (
              <Badge variant="outline">Verified</Badge>
            ) : null}
          </div>
        ),
      },
    ];

    if (access.view || access.edit || access.delete) {
      baseColumns.push({
        id: "actions",
        header: () => <span className="sr-only">Actions</span>,
        enableHiding: false,
        cell: ({ row }) => {
          const property = row.original;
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
                  <DropdownMenuItem
                    onClick={() => {
                      dispatch(setEditId({ feature: "property", id: property.id }));
                      navigate("/properties/detail");
                    }}
                  >
                    <EyeIcon />
                    View details
                  </DropdownMenuItem>
                  {access.edit ? (
                    <DropdownMenuItem
                      onClick={() => {
                        dispatch(setEditId({ feature: "property", id: property.id }));
                        navigate("/properties/edit");
                      }}
                    >
                      <PencilIcon />
                      Edit
                    </DropdownMenuItem>
                  ) : null}
                  {access.delete ? (
                    <>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        variant="destructive"
                        onClick={() => setPropertyToDelete(property)}
                      >
                        <Trash2Icon />
                        Delete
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
  }, [access.delete, access.edit, access.view, dispatch, navigate]);

  if (isError) {
    return (
      <ErrorAlert
        title="Failed to load properties"
        description="We could not fetch the properties list. Please try again later."
      />
    );
  }

  return (
    <PageContainer variant="full">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">Properties</h1>
        <p className="text-muted-foreground">
          {isLandlordView
            ? "Your property listings, verification status, and availability."
            : "Manage listings, verification status, and availability."}
        </p>
      </div>

      <DataTable
        columns={columns}
        data={rows}
        loading={isLoading}
        searchPlaceholder="Search properties..."
        emptyMessage="No properties found."
        printTitle="Properties"
        toolbar={
          <div className="flex items-center gap-2">
            {canAccess(["View Verified Properties", "View Properties"]) ? (
              <Button variant="outline" onClick={() => navigate("/browse")}>
                Browse verified
              </Button>
            ) : null}
            {access.add ? (
              <Button onClick={() => navigate("/properties/add")}>
                <PlusIcon />
                New Property
              </Button>
            ) : null}
          </div>
        }
      />

      <AlertDialog
        open={Boolean(propertyToDelete)}
        onOpenChange={(open) => !open && setPropertyToDelete(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete property?</AlertDialogTitle>
            <AlertDialogDescription>
              This will archive "{propertyToDelete?.title}". Active queue entries
              may be affected.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={handleDelete}
              disabled={isDeleting}
            >
              {isDeleting ? <Spinner /> : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </PageContainer>
  );
}
