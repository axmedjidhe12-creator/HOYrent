import { useMemo, useState } from "react";
import { RoleBadge } from "@/components/common/RoleBadge";
import { StatusBadge } from "@/components/common/StatusBadge";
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
  useDeleteUserMutation,
  useGetUsersQuery,
} from "@/features/users/api/usersApiSlice";
import { usePermissions } from "@/hooks/usePermissions";
import { setEditId } from "@/app/slices/commonSlice";
import { DataTable } from "@/components/common/DataTable";
import { ErrorAlert } from "@/components/error-alert";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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

function getInitials(first = "", last = "") {
  return `${first?.[0] ?? ""}${last?.[0] ?? ""}`.toUpperCase() || "U";
}

export default function UsersPage() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { data: users = [], isLoading, isError } = useGetUsersQuery();
  const [deleteUser, { isLoading: isDeleting }] = useDeleteUserMutation();
  const { canAccess } = usePermissions();

  const access = {
    add: canAccess(["Add Users"]),
    edit: canAccess(["Edit Users"]),
    delete: canAccess(["Delete Users"]),
    view: canAccess(["View Users"]),
  };

  const [userToDelete, setUserToDelete] = useState(null);

  const handleDelete = async () => {
    if (!userToDelete) return;
    try {
      const result = await deleteUser({ id: userToDelete.id }).unwrap();
      if (result?.error || result?.message !== "Successfully Deleted") {
        toast.error("Could not delete user", {
          description: result?.message || "Please try again.",
        });
        return;
      }
      toast.success("User deleted successfully");
      setUserToDelete(null);
    } catch (err) {
      toast.error("Could not delete user", {
        description: err?.data?.message || err?.message || "Please try again.",
      });
    }
  };

  const columns = useMemo(() => {
    const baseColumns = [
      {
      accessorKey: "full_name",
      header: "Name",
      enableHiding: true,
      cell: ({ row }) => {
        const user = row.original;
        return (
          <div className="flex items-center gap-3">
            <Avatar className="size-8">
              <AvatarImage src={user.img_url} alt={user.first_name} />
              <AvatarFallback className="text-xs">
                {getInitials(user.first_name, user.last_name)}
              </AvatarFallback>
            </Avatar>
            <span className="font-medium">
              {user.full_name || `${user.first_name} ${user.last_name}`}
            </span>
          </div>
        );
      },
      },
      { accessorKey: "username", header: "Username", enableHiding: true },
      { accessorKey: "email", header: "Email", enableHiding: true },
      {
      accessorKey: "role",
      header: "Role",
      enableHiding: true,
      cell: ({ row }) =>
        row.original.role ? (
          <RoleBadge role={row.original.role} />
        ) : (
          <span className="text-muted-foreground">—</span>
        ),
      },
      {
      accessorKey: "confirmed",
      header: "Confirmed",
      enableHiding: true,
      cell: ({ row }) =>
        row.original.confirmed ? (
          <Badge variant="outline">Yes</Badge>
        ) : (
          <span className="text-muted-foreground">No</span>
        ),
      },
      {
      accessorKey: "active",
      header: "Status",
      enableHiding: true,
      cell: ({ row }) => (
        <StatusBadge status={row.original.active ? "active" : "inactive"} />
      ),
      },
    ];

    if (access.view || access.edit || access.delete) {
      baseColumns.push({
        id: "actions",
        header: () => <span className="sr-only">Actions</span>,
        enableHiding: false,
        cell: ({ row }) => {
          const user = row.original;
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
                  <DropdownMenuItem onClick={() => {
                    dispatch(setEditId({ feature: "user", id: user.id }));
                    navigate("/users/detail");
                  }}>
                    <EyeIcon />
                    View details
                  </DropdownMenuItem>
                  {access.edit ? (
                    <DropdownMenuItem
                      onClick={() => {
                        dispatch(setEditId({ feature: "user", id: user.id }));
                        navigate("/users/edit");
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
                        onClick={() => setUserToDelete(user)}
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
        title="Failed to load users"
        description="We could not fetch the users list. Please try again later."
      />
    );
  }

  return (
    <PageContainer variant="full">
      <div className="flex flex-col gap-1">
        <h1 className="text-h1">Users</h1>
        <p className="text-muted-foreground">
          Manage your team members, their roles, and permissions.
        </p>
      </div>

      <DataTable
        columns={columns}
        data={users}
        loading={isLoading}
        searchPlaceholder="Search users..."
        emptyMessage="No users found."
        toolbar={
          access.add ? (
            <Button onClick={() => navigate("/users/add")}>
              <PlusIcon />
              New User
            </Button>
          ) : null
        }
      />

      {/* Delete confirmation */}
      <AlertDialog
        open={Boolean(userToDelete)}
        onOpenChange={(open) => !open && setUserToDelete(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete user?</AlertDialogTitle>
            <AlertDialogDescription>
              {userToDelete?.active
                ? `"${userToDelete?.full_name}" is still active. Deactivate the user before deleting.`
                : `This will permanently remove "${userToDelete?.full_name}". This action cannot be undone.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={handleDelete}
              disabled={isDeleting || userToDelete?.active}
            >
              {isDeleting ? <Spinner /> : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </PageContainer>
  );
}
