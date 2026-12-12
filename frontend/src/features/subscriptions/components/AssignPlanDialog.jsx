import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SUBSCRIPTION_CURRENCIES } from "@/features/subscriptions/utils/currencies";
import { useUpdateSubscriptionMutation } from "@/features/subscriptions/api/subscriptionsApiSlice";

export function AssignPlanDialog({
  open,
  onOpenChange,
  subscription,
  plans = [],
}) {
  const [updateSubscription, { isLoading }] = useUpdateSubscriptionMutation();
  const [planId, setPlanId] = useState("");
  const [status, setStatus] = useState("active");
  const [currency, setCurrency] = useState("ETB");
  const [customPrice, setCustomPrice] = useState("");
  const [notes, setNotes] = useState("");

  useEffect(() => {
    if (!subscription) return;
    setPlanId(String(subscription.plan_id || subscription.SubscriptionPlan?.id || ""));
    setStatus(subscription.status || "active");
    setCurrency(subscription.currency || "ETB");
    setCustomPrice(
      subscription.custom_price_cents != null
        ? String(Number(subscription.custom_price_cents) / 100)
        : ""
    );
    setNotes(subscription.notes || "");
  }, [subscription]);

  const selectedPlan = plans.find((p) => String(p.id) === String(planId));
  const isEnterprise = selectedPlan?.code === "enterprise";

  const handleSave = async () => {
    if (!subscription?.id) return;
    try {
      const body = {
        id: subscription.id,
        plan_id: Number(planId),
        status,
        currency,
        notes: notes || null,
        custom_price_cents:
          isEnterprise && customPrice !== ""
            ? Math.round(Number(customPrice) * 100)
            : null,
      };
      const result = await updateSubscription(body).unwrap();
      if (result?.error) {
        toast.error("Could not update subscription", {
          description: result?.message || "Please try again.",
        });
        return;
      }
      toast.success(result?.message || "Subscription updated");
      onOpenChange?.(false);
    } catch (err) {
      toast.error("Could not update subscription", {
        description: err?.data?.message || err?.message || "Please try again.",
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Manage subscription</DialogTitle>
          <DialogDescription>
            Activate or assign a plan. Currency is admin-controlled
            {isEnterprise ? "; set a custom monthly price for Enterprise" : ""}.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4 py-2">
          <div className="flex flex-col gap-2">
            <Label>Plan</Label>
            <Select
              value={planId}
              onValueChange={(value) => {
                if (value != null) setPlanId(String(value));
              }}
              items={plans.map((p) => ({ label: p.name, value: String(p.id) }))}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select plan" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {plans.map((plan) => (
                    <SelectItem key={plan.id} value={String(plan.id)}>
                      {plan.name}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col gap-2">
            <Label>Status</Label>
            <Select
              value={status}
              onValueChange={(value) => {
                if (value != null) setStatus(value);
              }}
              items={[
                { label: "Pending", value: "pending" },
                { label: "Active", value: "active" },
                { label: "Trialing", value: "trialing" },
                { label: "Cancelled", value: "cancelled" },
              ]}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="trialing">Trialing</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-2">
              <Label>Currency</Label>
              <Select
                value={currency}
                onValueChange={(value) => {
                  if (value != null) setCurrency(value);
                }}
                items={SUBSCRIPTION_CURRENCIES}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Currency" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {SUBSCRIPTION_CURRENCIES.map((item) => (
                      <SelectItem key={item.value} value={item.value}>
                        {item.label}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>
            {isEnterprise ? (
              <div className="flex flex-col gap-2">
                <Label>Custom price / mo</Label>
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  value={customPrice}
                  onChange={(e) => setCustomPrice(e.target.value)}
                  placeholder="e.g. 100"
                />
              </div>
            ) : (
              <div />
            )}
          </div>

          <div className="flex flex-col gap-2">
            <Label>Notes</Label>
            <Input
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional admin notes"
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange?.(false)}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={isLoading || !planId}>
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
