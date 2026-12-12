import { useMemo, useState } from "react";
import { toast } from "sonner";
import {
  CheckCircle2Icon,
  MoreVerticalIcon,
  PencilIcon,
  PlusIcon,
} from "lucide-react";
import {
  useGetBillingInvoicesQuery,
  useGetSubscriptionPlansQuery,
  useGetSubscriptionsQuery,
  useUpdateBillingInvoiceMutation,
  useUpdateSubscriptionMutation,
  useUpdateSubscriptionPlanMutation,
} from "@/features/subscriptions/api/subscriptionsApiSlice";
import { AssignPlanDialog } from "@/features/subscriptions/components/AssignPlanDialog";
import { PlanFormDialog } from "@/features/subscriptions/components/PlanFormDialog";
import { SubscriptionStatusBadge } from "@/features/subscriptions/components/SubscriptionStatusBadge";
import { BillingStatusBadge } from "@/features/subscriptions/components/BillingStatusBadge";
import { formatPlanPrice } from "@/features/subscriptions/utils/currencies";
import { DataTable } from "@/components/common/DataTable";
import { ErrorAlert } from "@/components/error-alert";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Spinner } from "@/components/ui/spinner";
import { PageContainer } from "@/components/common/PageContainer";

export default function AdminSubscriptionsPage() {
  const [tab, setTab] = useState("subscriptions");
  const {
    data: subscriptions = [],
    isLoading: subsLoading,
    isError: subsError,
  } = useGetSubscriptionsQuery();
  const {
    data: plans = [],
    isLoading: plansLoading,
    isError: plansError,
  } = useGetSubscriptionPlansQuery();
  const {
    data: invoices = [],
    isLoading: billingLoading,
    isError: billingError,
  } = useGetBillingInvoicesQuery();

  const [updateSubscription] = useUpdateSubscriptionMutation();
  const [updatePlan] = useUpdateSubscriptionPlanMutation();
  const [updateInvoice] = useUpdateBillingInvoiceMutation();

  const [editingSub, setEditingSub] = useState(null);
  const [planDialogOpen, setPlanDialogOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState(null);

  const handleQuickStatus = async (row, status) => {
    try {
      const result = await updateSubscription({ id: row.id, status }).unwrap();
      if (result?.error) {
        toast.error("Could not update status", {
          description: result?.message || "Please try again.",
        });
        return;
      }
      toast.success(result?.message || "Subscription updated");
    } catch (err) {
      toast.error("Could not update status", {
        description: err?.data?.message || err?.message || "Please try again.",
      });
    }
  };

  const handleConfirmPaid = async (invoice) => {
    try {
      const result = await updateInvoice({
        id: invoice.id,
        status: "paid",
        activate: true,
      }).unwrap();
      if (result?.error) {
        toast.error("Could not confirm payment", {
          description: result?.message || "Please try again.",
        });
        return;
      }
      toast.success(result?.message || "Payment confirmed");
    } catch (err) {
      toast.error("Could not confirm payment", {
        description: err?.data?.message || err?.message || "Please try again.",
      });
    }
  };

  const subscriptionColumns = useMemo(
    () => [
      {
        accessorKey: "landlord",
        header: "Landlord",
        enableHiding: false,
        cell: ({ row }) => {
          const user = row.original.SubscriptionLandlord;
          const name = [user?.first_name, user?.last_name]
            .filter(Boolean)
            .join(" ");
          return (
            <div className="flex flex-col">
              <span className="font-medium">{name || user?.username || "—"}</span>
              <span className="text-xs text-muted-foreground">
                {user?.email || "—"}
              </span>
            </div>
          );
        },
      },
      {
        accessorKey: "plan",
        header: "Plan",
        cell: ({ row }) =>
          row.original.SubscriptionPlan?.name || `Plan #${row.original.plan_id}`,
      },
      {
        accessorKey: "status",
        header: "Status",
        cell: ({ row }) => (
          <SubscriptionStatusBadge
            status={row.original.status}
            expiresAt={row.original.expires_at}
          />
        ),
      },
      {
        accessorKey: "billing",
        header: "Billing",
        cell: ({ row }) => {
          const sub = row.original;
          const plan = sub.SubscriptionPlan;
          const cents =
            sub.custom_price_cents != null
              ? sub.custom_price_cents
              : plan?.price_cents;
          return formatPlanPrice(cents, sub.currency || plan?.currency);
        },
      },
      {
        id: "actions",
        header: "",
        cell: ({ row }) => {
          const sub = row.original;
          return (
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-8 text-muted-foreground"
                  />
                }
              >
                <MoreVerticalIcon />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-40">
                <DropdownMenuItem onClick={() => setEditingSub(sub)}>
                  <PencilIcon />
                  Manage
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={() => handleQuickStatus(sub, "active")}
                >
                  Activate
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => handleQuickStatus(sub, "trialing")}
                >
                  Set trialing
                </DropdownMenuItem>
                <DropdownMenuItem
                  variant="destructive"
                  onClick={() => handleQuickStatus(sub, "cancelled")}
                >
                  Cancel
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          );
        },
      },
    ],
    []
  );

  const planColumns = useMemo(
    () => [
      {
        accessorKey: "name",
        header: "Plan",
        enableHiding: false,
        cell: ({ row }) => (
          <div className="flex flex-col">
            <span className="font-medium">{row.original.name}</span>
            <span className="text-xs text-muted-foreground">
              {row.original.code}
            </span>
          </div>
        ),
      },
      {
        accessorKey: "price",
        header: "Price",
        cell: ({ row }) =>
          formatPlanPrice(row.original.price_cents, row.original.currency),
      },
      {
        accessorKey: "currency",
        header: "Currency",
        cell: ({ row }) => row.original.currency,
      },
      {
        accessorKey: "limits",
        header: "Properties",
        cell: ({ row }) => {
          const { min_properties: min, max_properties: max } = row.original;
          if (max == null) return "Unlimited";
          if (min != null) return `${min}–${max}`;
          return `Up to ${max}`;
        },
      },
      {
        accessorKey: "is_active",
        header: "Status",
        cell: ({ row }) => (
          <Badge variant={row.original.is_active ? "secondary" : "outline"}>
            {row.original.is_active ? "Active" : "Inactive"}
          </Badge>
        ),
      },
      {
        id: "actions",
        header: "",
        cell: ({ row }) => {
          const plan = row.original;
          return (
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-8 text-muted-foreground"
                  />
                }
              >
                <MoreVerticalIcon />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-40">
                <DropdownMenuItem
                  onClick={() => {
                    setEditingPlan(plan);
                    setPlanDialogOpen(true);
                  }}
                >
                  <PencilIcon />
                  Edit
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={async () => {
                    try {
                      await updatePlan({
                        id: plan.id,
                        is_active: !plan.is_active,
                      }).unwrap();
                      toast.success(
                        plan.is_active ? "Plan deactivated" : "Plan activated"
                      );
                    } catch (err) {
                      toast.error("Could not update plan", {
                        description:
                          err?.data?.message ||
                          err?.message ||
                          "Please try again.",
                      });
                    }
                  }}
                >
                  {plan.is_active ? "Deactivate" : "Activate"}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          );
        },
      },
    ],
    [updatePlan]
  );

  const billingColumns = useMemo(
    () => [
      {
        accessorKey: "invoice",
        header: "Invoice",
        enableHiding: false,
        cell: ({ row }) => (
          <div className="flex flex-col">
            <span className="font-medium">{row.original.invoice_number}</span>
            <span className="text-xs text-muted-foreground">
              {row.original.BillingPlan?.name || "Plan"}
            </span>
          </div>
        ),
      },
      {
        accessorKey: "landlord",
        header: "Landlord",
        cell: ({ row }) => {
          const user = row.original.BillingLandlord;
          const name = [user?.first_name, user?.last_name]
            .filter(Boolean)
            .join(" ");
          return name || user?.email || "—";
        },
      },
      {
        accessorKey: "amount",
        header: "Amount",
        cell: ({ row }) =>
          formatPlanPrice(row.original.amount_cents, row.original.currency),
      },
      {
        accessorKey: "method",
        header: "Method",
        cell: ({ row }) =>
          row.original.payment_method?.replaceAll("_", " ") || "—",
      },
      {
        accessorKey: "status",
        header: "Status",
        cell: ({ row }) => (
          <BillingStatusBadge status={row.original.status} />
        ),
      },
      {
        id: "actions",
        header: "",
        cell: ({ row }) => {
          const invoice = row.original;
          const canConfirm = [
            "pending_payment",
            "awaiting_confirmation",
          ].includes(invoice.status);
          return (
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-8 text-muted-foreground"
                  />
                }
              >
                <MoreVerticalIcon />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                {canConfirm ? (
                  <DropdownMenuItem onClick={() => handleConfirmPaid(invoice)}>
                    <CheckCircle2Icon />
                    Mark paid & activate
                  </DropdownMenuItem>
                ) : null}
                <DropdownMenuItem
                  onClick={async () => {
                    try {
                      await updateInvoice({
                        id: invoice.id,
                        status: "failed",
                      }).unwrap();
                      toast.success("Invoice marked failed");
                    } catch (err) {
                      toast.error("Update failed", {
                        description:
                          err?.data?.message ||
                          err?.message ||
                          "Please try again.",
                      });
                    }
                  }}
                >
                  Mark failed
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          );
        },
      },
    ],
    []
  );

  if (subsError || plansError || billingError) {
    return (
      <ErrorAlert
        title="Failed to load subscription admin"
        description="We could not fetch subscriptions, plans, or billing."
      />
    );
  }

  const loading = subsLoading || plansLoading || billingLoading;

  return (
    <PageContainer variant="full">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Subscription management
          </h1>
          <p className="text-muted-foreground">
            Create plans, confirm payments, and activate landlord subscriptions.
          </p>
        </div>
        {tab === "plans" ? (
          <Button
            onClick={() => {
              setEditingPlan(null);
              setPlanDialogOpen(true);
            }}
          >
            <PlusIcon />
            New plan
          </Button>
        ) : null}
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <Spinner />
        </div>
      ) : (
        <Tabs value={tab} onValueChange={setTab} className="gap-4">
          <TabsList>
            <TabsTrigger value="subscriptions">Subscriptions</TabsTrigger>
            <TabsTrigger value="plans">Plans</TabsTrigger>
            <TabsTrigger value="billing">Billing</TabsTrigger>
          </TabsList>

          <TabsContent value="subscriptions" className="mt-4">
            <DataTable
              data={Array.isArray(subscriptions) ? subscriptions : []}
              columns={subscriptionColumns}
              searchPlaceholder="Search subscriptions..."
              printTitle="Subscriptions"
            />
          </TabsContent>

          <TabsContent value="plans" className="mt-4">
            <DataTable
              data={Array.isArray(plans) ? plans : []}
              columns={planColumns}
              searchPlaceholder="Search plans..."
              printTitle="Subscription plans"
            />
          </TabsContent>

          <TabsContent value="billing" className="mt-4">
            <DataTable
              data={Array.isArray(invoices) ? invoices : []}
              columns={billingColumns}
              searchPlaceholder="Search invoices..."
              printTitle="Subscription billing"
            />
          </TabsContent>
        </Tabs>
      )}

      <AssignPlanDialog
        open={Boolean(editingSub)}
        onOpenChange={(open) => {
          if (!open) setEditingSub(null);
        }}
        subscription={editingSub}
        plans={plans}
      />

      <PlanFormDialog
        open={planDialogOpen}
        onOpenChange={(open) => {
          setPlanDialogOpen(open);
          if (!open) setEditingPlan(null);
        }}
        plan={editingPlan}
      />
    </PageContainer>
  );
}
