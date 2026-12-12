import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { toast } from "sonner";
import {
  UserIcon,
  EyeIcon,
  MailIcon,
  MoreVerticalIcon,
  PencilIcon,
  PlusIcon,
  Trash2Icon,
  PhoneIcon,
} from "lucide-react";

import {
  useDeleteClientMutation,
  useGetClientsQuery,
} from "@/features/clients/api/clientsApiSlice";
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

export default function ClientsPage() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { data: clients = [], isLoading, isError } = useGetClientsQuery();
  const [deleteClient, { isLoading: isDeleting }] = useDeleteClientMutation();
  const { canAccess } = usePermissions();

  const access = {
    add: canAccess(["Manage Clients"]),
    edit: canAccess(["Manage Clients"]),
    delete: canAccess(["Manage Clients"]),
    view: canAccess(["Manage Clients"]),
  };

  const [clientToDelete, setClientToDelete] = useState(null);

  const handleDelete = async () => {
    if (!clientToDelete) return;
    try {
      const result = await deleteClient({ id: clientToDelete.id }).unwrap();
      if (result?.error || result?.message !== "Successfully Deleted") {
        toast.error("Could not delete client", {
          description: result?.message || "Please try again.",
        });
        return;
      }
      toast.success("Client deleted successfully");
      setClientToDelete(null);
    } catch (err) {
      toast.error("Could not delete client", {
        description: err?.data?.message || err?.message || "Please try again.",
      });
    }
  };

  const columns = useMemo(() => {
    const baseColumns = [
      {
        accessorKey: "full_name",
        header: "Client",
        enableHiding: false,
        cell: ({ row }) => {
          const client = row.original;
          return (
            <div className="flex items-center gap-3">
              <div className="flex size-8 shrink-0 items-center justify-center rounded border bg-muted">
                <UserIcon className="size-4 text-muted-foreground" />
              </div>
              <span className="font-medium">{client.full_name}</span>
            </div>
          );
        },
      },
      {
        accessorKey: "email",
        header: "Contact",
        enableHiding: true,
        cell: ({ row }) => {
          const client = row.original;
          return (
            <div className="flex flex-col gap-1">
              {client.email && (
                <div className="flex items-center gap-1.5 text-xs">
                  <MailIcon className="size-3 text-muted-foreground" />
                  <span>{client.email}</span>
                </div>
              )}
              {client.phone && (
                <div className="flex items-center gap-1.5 text-xs">
                  <PhoneIcon className="size-3 text-muted-foreground" />
                  <span>{client.phone}</span>
                </div>
              )}
            </div>
          );
        },
      },
      {
        accessorKey: "companiesCount",
        header: "Companies",
        enableHiding: true,
        cell: ({ row }) => (
          <Badge variant="secondary">{row.original.companiesCount ?? 0}</Badge>
        ),
      },
      {
        accessorKey: "licenses",
        header: "Licenses",
        enableHiding: true,
        cell: ({ row }) => (
          <span className="text-sm font-medium">{row.original.licenses ?? 0}</span>
        ),
      },
    ];

    if (access.view || access.edit || access.delete) {
      baseColumns.push({
        id: "actions",
        header: () => <span className="sr-only">Actions</span>,
        enableHiding: false,
        cell: ({ row }) => {
          const client = row.original;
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
                      dispatch(setEditId({ feature: "client", id: client.id }));
                      navigate("/clients/detail");
                    }}
                  >
                    <EyeIcon />
                    View details
                  </DropdownMenuItem>
                  {access.edit ? (
                    <DropdownMenuItem
                      onClick={() => {
                        dispatch(setEditId({ feature: "client", id: client.id }));
                        navigate("/clients/edit");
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
                        onClick={() => setClientToDelete(client)}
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
        title="Failed to load clients"
        description="We could not fetch the clients list. Please try again later."
      />
    );
  }

  return (
    <PageContainer variant="full">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">Clients</h1>
        <p className="text-muted-foreground">
          Manage your clients and their allocated resources.
        </p>
      </div>

      <DataTable
        columns={columns}
        data={clients}
        loading={isLoading}
        searchPlaceholder="Search clients..."
        emptyMessage="No clients found."
        toolbar={
          access.add ? (
            <Button onClick={() => navigate("/clients/add")}>
              <PlusIcon />
              New Client
            </Button>
          ) : null
        }
      />

      <AlertDialog
        open={Boolean(clientToDelete)}
        onOpenChange={(open) => !open && setClientToDelete(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete client?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently remove "{clientToDelete?.full_name}". This action
              cannot be undone. All related users, roles and data linked to this client
              will be permanently deleted.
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
