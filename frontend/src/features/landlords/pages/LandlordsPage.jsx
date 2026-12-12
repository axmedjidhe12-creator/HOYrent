import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import {
  EyeIcon,
  MoreVerticalIcon,
  PencilIcon,
  PlusIcon,
  UserIcon,
} from "lucide-react";

import { useGetLandlordsQuery } from "@/features/landlords/api/landlordsApiSlice";
import { usePermissions } from "@/hooks/usePermissions";
import { setEditId } from "@/app/slices/commonSlice";
import { DataTable } from "@/components/common/DataTable";
import { ErrorAlert } from "@/components/error-alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { PageContainer } from "@/components/common/PageContainer";

function statusVariant(status) {
  if (status === "verified") return "default";
  if (status === "rejected") return "destructive";
  return "secondary";
}

export default function LandlordsPage() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { data: landlords = [], isLoading, isError } = useGetLandlordsQuery();
  const { canAccess, isSuperAdmin } = usePermissions();

  const isOwnProfileView = !isSuperAdmin;

  const access = {
    add: canAccess(["Edit Landlord Profile", "Add Landlords"]),
    edit: canAccess(["Edit Landlord Profile", "Edit Landlords"]),
    view: canAccess([
      "View Landlords",
      "Verify Landlords",
      "Manage Verifications",
      "Edit Landlord Profile",
    ]),
  };

  const rows = Array.isArray(landlords) ? landlords : [];

  const columns = useMemo(() => {
    const baseColumns = [
      {
        accessorKey: "business_name",
        header: "Landlord",
        enableHiding: false,
        cell: ({ row }) => {
          const item = row.original;
          const user = item.LandlordUser;
          const name =
            item.business_name ||
            `${user?.first_name ?? ""} ${user?.last_name ?? ""}`.trim() ||
            "—";
          return (
            <div className="flex items-center gap-3">
              <div className="flex size-8 shrink-0 items-center justify-center rounded border bg-muted">
                <UserIcon className="size-4 text-muted-foreground" />
              </div>
              <div className="flex flex-col">
                <span className="font-medium">{name}</span>
                <span className="text-xs text-muted-foreground">
                  {user?.email || user?.phone || "—"}
                </span>
              </div>
            </div>
          );
        },
      },
      {
        accessorKey: "national_id",
        header: "National ID",
        enableHiding: true,
        cell: ({ row }) => row.original.national_id || "—",
      },
      {
        accessorKey: "city",
        header: "City",
        enableHiding: true,
        cell: ({ row }) => row.original.city || "—",
      },
      {
        accessorKey: "verification_status",
        header: "Status",
        enableHiding: true,
        cell: ({ row }) => (
          <Badge variant={statusVariant(row.original.verification_status)}>
            {row.original.verification_status}
          </Badge>
        ),
      },
    ];

    if (access.view || access.edit) {
      baseColumns.push({
        id: "actions",
        header: () => <span className="sr-only">Actions</span>,
        enableHiding: false,
        cell: ({ row }) => {
          const landlord = row.original;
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
                      dispatch(setEditId({ feature: "landlord", id: landlord.id }));
                      navigate("/landlords/detail");
                    }}
                  >
                    <EyeIcon />
                    View details
                  </DropdownMenuItem>
                  {access.edit ? (
                    <DropdownMenuItem
                      onClick={() => {
                        dispatch(setEditId({ feature: "landlord", id: landlord.id }));
                        navigate("/landlords/edit");
                      }}
                    >
                      <PencilIcon />
                      Edit
                    </DropdownMenuItem>
                  ) : null}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          );
        },
      });
    }

    return baseColumns;
  }, [access.edit, access.view, dispatch, navigate]);

  if (isError) {
    return (
      <ErrorAlert
        title="Failed to load landlords"
        description="We could not fetch the landlords list. Please try again later."
      />
    );
  }

  return (
    <PageContainer variant="full">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">
          {isOwnProfileView ? "My Landlord Profile" : "Landlords"}
        </h1>
        <p className="text-muted-foreground">
          {isOwnProfileView
            ? "Your identity verification and landlord profile."
            : "Manage landlord profiles and identity verification."}
        </p>
      </div>

      <DataTable
        columns={columns}
        data={rows}
        loading={isLoading}
        searchPlaceholder="Search landlords..."
        emptyMessage="No landlords found."
        printTitle={isOwnProfileView ? "My Landlord Profile" : "Landlords"}
        toolbar={
          access.add ? (
            <Button onClick={() => navigate("/landlords/add")}>
              <PlusIcon />
              Register as Landlord
            </Button>
          ) : null
        }
      />
    </PageContainer>
  );
}
