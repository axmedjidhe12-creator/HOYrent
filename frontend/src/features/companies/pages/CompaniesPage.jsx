import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { toast } from "sonner";
import { RowMenuTrigger } from "@/components/common/RowMenuTrigger";
import {
  Building2Icon,
  EyeIcon,
  GlobeIcon,
  MailIcon,
  PencilIcon,
  PlusIcon,
  Trash2Icon,
} from "lucide-react";

import {
  useDeleteCompanyMutation,
  useGetCompaniesQuery,
} from "@/features/companies/api/companiesApiSlice";
import { usePermissions } from "@/hooks/usePermissions";
import { setEditId } from "@/app/slices/commonSlice";
import { DataTable } from "@/components/common/DataTable";
import { ErrorAlert } from "@/components/error-alert";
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

export default function CompaniesPage() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { data: companies = [], isLoading, isError } = useGetCompaniesQuery();
  const [deleteCompany, { isLoading: isDeleting }] = useDeleteCompanyMutation();
  const { canAccess } = usePermissions();

  const access = {
    add: canAccess(["Manage Companies", "Preferences"]),
    edit: canAccess(["Manage Companies", "Preferences"]),
    delete: canAccess(["Manage Companies", "Preferences"]),
    view: canAccess(["Manage Companies", "Preferences"]),
  };

  const [companyToDelete, setCompanyToDelete] = useState(null);

  const handleDelete = async () => {
    if (!companyToDelete) return;
    try {
      const result = await deleteCompany({ id: companyToDelete.id }).unwrap();
      if (result?.error || result?.message !== "Successfully Deleted") {
        toast.error("Could not delete company", {
          description: result?.message || "Please try again.",
        });
        return;
      }
      toast.success("Company deleted successfully");
      setCompanyToDelete(null);
    } catch (err) {
      toast.error("Could not delete company", {
        description: err?.data?.message || err?.message || "Please try again.",
      });
    }
  };

  const columns = useMemo(() => {
    const baseColumns = [
      {
        accessorKey: "name",
        header: "Company",
        enableHiding: false,
        cell: ({ row }) => {
          const company = row.original;
          return (
            <div className="flex flex-col gap-0.5">
              <div className="flex items-center gap-3">
                <div className="flex size-8 shrink-0 items-center justify-center rounded border bg-muted">
                  <Building2Icon className="size-4 text-muted-foreground" />
                </div>
                <span className="font-medium">{company.name}</span>
              </div>
              {company.ClientCompany && (
                <div className="ml-11 text-[10px] text-muted-foreground uppercase tracking-wider">
                  Client: {company.ClientCompany.full_name}
                </div>
              )}
            </div>
          );
        },
      },
      {
        accessorKey: "email",
        header: "Contact",
        enableHiding: true,
        meta: {
          printValue: ({ email, phone }) => [email, phone].filter(Boolean).join(", ") || "—",
        },
        cell: ({ row }) => {
          const company = row.original;
          return (
            <div className="flex flex-col gap-1">
              {company.email && (
                <div className="flex items-center gap-1.5 text-xs">
                  <MailIcon className="size-3 text-muted-foreground" />
                  <span>{company.email}</span>
                </div>
              )}
              {company.phone && (
                <div className="flex items-center gap-1.5 text-xs">
                  <GlobeIcon className="size-3 text-muted-foreground" />
                  <span>{company.phone}</span>
                </div>
              )}
            </div>
          );
        },
      },
      {
        accessorKey: "city",
        header: "Location",
        enableHiding: true,
        meta: {
          printValue: ({ city, country }) => [city, country].filter(Boolean).join(", ") || "—",
        },
        cell: ({ row }) => {
          const { city, country } = row.original;
          if (!city && !country) return <span className="text-muted-foreground">—</span>;
          return (
            <span className="text-sm">
              {[city, country].filter(Boolean).join(", ")}
            </span>
          );
        },
      },
      {
        accessorKey: "primary_color",
        header: "Brand",
        enableHiding: true,
        cell: ({ row }) => (
          <div className="flex items-center gap-2">
            <div
              className="size-4 rounded-full border"
              style={{ backgroundColor: row.original.primary_color }}
            />
            <span className="text-xs font-mono uppercase">
              {row.original.primary_color}
            </span>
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
          const company = row.original;
          return (
            <div className="flex justify-end">
              <DropdownMenu>
                <RowMenuTrigger />
                <DropdownMenuContent align="end">
                  <DropdownMenuItem
                    onClick={() => {
                      dispatch(setEditId({ feature: "company", id: company.id }));
                      navigate("/companies/detail");
                    }}
                  >
                    <EyeIcon />
                    View details
                  </DropdownMenuItem>
                  {access.edit ? (
                    <DropdownMenuItem
                      onClick={() => {
                        dispatch(setEditId({ feature: "company", id: company.id }));
                        navigate("/companies/edit");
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
                        onClick={() => setCompanyToDelete(company)}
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
        title="Failed to load companies"
        description="We could not fetch the companies list. Please try again later."
      />
    );
  }

  return (
    <PageContainer variant="full">
      <div className="flex flex-col gap-1">
        <h1 className="text-h1">Companies</h1>
        <p className="text-muted-foreground">
          Manage your business entities and their contact information.
        </p>
      </div>

      <DataTable
        density="compact"
        columns={columns}
        data={companies}
        loading={isLoading}
        searchPlaceholder="Search companies..."
        emptyMessage="No companies found."
        printTitle="Companies"
        toolbar={
          access.add ? (
            <Button onClick={() => navigate("/companies/add")}>
              <PlusIcon />
              New Company
            </Button>
          ) : null
        }
      />

      <AlertDialog
        open={Boolean(companyToDelete)}
        onOpenChange={(open) => !open && setCompanyToDelete(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete company?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently remove "{companyToDelete?.name}". This action
              cannot be undone. Ensure there are no active users linked to this
              company.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={handleDelete}
              disabled={isDeleting}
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
