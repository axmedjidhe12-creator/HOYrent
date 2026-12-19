import { useMemo, useState } from "react";
import { plural } from "@/lib/plural";
import { useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { toast } from "sonner";
import { RowMenuTrigger } from "@/components/common/RowMenuTrigger";
import {
  EyeIcon,
  PencilIcon,
  PlusIcon,
  Trash2Icon,
} from "lucide-react";

import {
  useDeleteRoleMutation,
  useGetRolesQuery,
} from "@/features/roles/api/rolesApiSlice";
import { usePermissions } from "@/hooks/usePermissions";
import { setEditId } from "@/app/slices/commonSlice";
import { DataTable } from "@/components/common/DataTable";
import { ErrorAlert } from "@/components/error-alert";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/avatar";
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
} from "@/components/ui/dropdown-menu";
import { Spinner } from "@/components/ui/spinner";
import { PageContainer } from "@/components/common/PageContainer";

function getInitials(name = "") {
  const parts = name.trim().split(/\s+/);
  return `${parts[0]?.[0] ?? ""}${parts[1]?.[0] ?? ""}`.toUpperCase() || "U";
}

export default function RolesPage() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { data: roles = [], isLoading, isError } = useGetRolesQuery();
  const [deleteRole, { isLoading: isDeleting }] = useDeleteRoleMutation();
  const { canAccess } = usePermissions();

  const access = {
    add: canAccess(["Add Role"]),
    edit: canAccess(["Edit Role"]),
    delete: canAccess(["Delete Role"]),
    view: canAccess(["View Role"]),
  };

  const [roleToDelete, setRoleToDelete] = useState(null);

  const handleDelete = async () => {
    if (!roleToDelete) return;
    try {
      const result = await deleteRole({ id: roleToDelete.id }).unwrap();
      if (result?.error || result?.message !== "Successfully Deleted") {
        toast.error("Could not delete role", {
          description: result?.message || "Please try again.",
        });
        return;
      }
      toast.success("Role deleted successfully");
      setRoleToDelete(null);
    } catch (err) {
      toast.error("Could not delete role", {
        description: err?.data?.message || err?.message || "Please try again.",
      });
    }
  };

  const columns = useMemo(() => {
    const baseColumns = [
      {
        accessorKey: "role",
        header: "Role",
        enableHiding: true,
        cell: ({ row }) => {
          const role = row.original;
          return (
            <div className="flex items-center gap-3">
              <span
                className="size-4 shrink-0 rounded-full border"
                style={{ backgroundColor: role.color }}
              />
              <span className="font-medium">{role.role}</span>
            </div>
          );
        },
      },
      {
        id: "users_count",
        header: "Users",
        enableHiding: true,
        meta: { numeric: false, printValue: (role) => role.users?.length ?? 0 },
        cell: ({ row }) => (
          <Badge variant="secondary">{row.original.users?.length ?? 0}</Badge>
        ),
      },
      {
        id: "members",
        header: "Members",
        enableHiding: true,
        meta: {
          printValue: (role) => (role.users ?? []).map((user) => user.name).join(", ") || "—",
        },
        cell: ({ row }) => {
          const users = row.original.users ?? [];
          if (!users.length) {
            return <span className="text-muted-foreground">—</span>;
          }
          return (
            <div className="flex -space-x-2">
              {users.slice(0, 5).map((user) => (
                <Avatar key={user.id} className="size-7 border-2 border-background">
                  <AvatarImage src={user.img_url} alt={user.name} />
                  <AvatarFallback className="text-[10px]">
                    {getInitials(user.name)}
                  </AvatarFallback>
                </Avatar>
              ))}
              {users.length > 5 ? (
                <span className="flex size-7 items-center justify-center rounded-full border-2 border-background bg-muted text-[10px] font-medium">
                  +{users.length - 5}
                </span>
              ) : null}
            </div>
          );
        },
      },
      {
        accessorKey: "system",
        header: "Type",
        enableHiding: true,
        meta: { printValue: (role) => (role.system ? "System" : "Custom") },
        cell: ({ row }) => (
          <Badge variant={row.original.system ? "secondary" : "outline"}>
            {row.original.system ? "System" : "Custom"}
          </Badge>
        ),
      },
    ];

    if (access.view || access.edit || access.delete) {
      baseColumns.push({
        id: "actions",
        header: () => <span className="sr-only">Actions</span>,
        enableHiding: false,
        cell: ({ row }) => {
          const role = row.original;
          const isProtected = role.id === 1 || role.system;
          return (
            <div className="flex justify-end">
              <DropdownMenu>
                <RowMenuTrigger />
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => {
                    dispatch(setEditId({ feature: "role", id: role.id }));
                    navigate("/roles/detail");
                  }}>
                    <EyeIcon />
                    View details
                  </DropdownMenuItem>
                  {access.edit ? (
                    <DropdownMenuItem
                      onClick={() => {
                        dispatch(setEditId({ feature: "role", id: role.id }));
                        navigate("/roles/edit");
                      }}
                    >
                      <PencilIcon />
                      Edit
                    </DropdownMenuItem>
                  ) : null}
                  {access.delete && !isProtected ? (
                    <>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        variant="destructive"
                        onClick={() => setRoleToDelete(role)}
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
  }, [access.delete, access.edit, access.view, navigate]);

  if (isError) {
    return (
      <ErrorAlert
        title="Failed to load roles"
        description="We could not fetch the roles list. Please try again later."
      />
    );
  }

  return (
    <PageContainer variant="full">
      <div className="flex flex-col gap-1">
        <h1 className="text-h1">Roles</h1>
        <p className="text-muted-foreground">
          Manage roles, their hierarchy, and assigned permissions.
        </p>
      </div>

      <DataTable
        density="compact"
        columns={columns}
        data={roles}
        loading={isLoading}
        searchPlaceholder="Search roles..."
        emptyMessage="No roles found."
        printTitle="Roles"
        toolbar={
          access.add ? (
            <Button onClick={() => navigate("/roles/add")}>
              <PlusIcon />
              New Role
            </Button>
          ) : null
        }
      />

      <AlertDialog
        open={Boolean(roleToDelete)}
        onOpenChange={(open) => !open && setRoleToDelete(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete role?</AlertDialogTitle>
            <AlertDialogDescription>
              {roleToDelete?.users?.length
                ? `"${roleToDelete?.role}" still has ${plural(roleToDelete.users.length, "user")}. Reassign them before deleting.`
                : `This will permanently remove "${roleToDelete?.role}". This action cannot be undone.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={handleDelete}
              disabled={isDeleting || Boolean(roleToDelete?.users?.length)}
            >
              {isDeleting ? <Spinner /> : null}
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </PageContainer>
  );
}
