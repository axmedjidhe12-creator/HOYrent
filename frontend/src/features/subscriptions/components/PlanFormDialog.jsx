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
import {
  useCreateSubscriptionPlanMutation,
  useUpdateSubscriptionPlanMutation,
} from "@/features/subscriptions/api/subscriptionsApiSlice";

export function PlanFormDialog({ open, onOpenChange, plan = null }) {
  const isEdit = Boolean(plan?.id);
  const [createPlan, { isLoading: creating }] =
    useCreateSubscriptionPlanMutation();
  const [updatePlan, { isLoading: updating }] =
    useUpdateSubscriptionPlanMutation();

  const [form, setForm] = useState({
    code: "",
    name: "",
    description: "",
    price: "",
    currency: "ETB",
    min_properties: "",
    max_properties: "",
    sort_order: "0",
    is_active: true,
    is_custom: false,
  });

  useEffect(() => {
    if (!open) return;
    if (plan) {
      setForm({
        code: plan.code || "",
        name: plan.name || "",
        description: plan.description || "",
        price:
          plan.price_cents != null ? String(Number(plan.price_cents) / 100) : "",
        currency: plan.currency || "ETB",
        min_properties:
          plan.min_properties != null ? String(plan.min_properties) : "",
        max_properties:
          plan.max_properties != null ? String(plan.max_properties) : "",
        sort_order: String(plan.sort_order ?? 0),
        is_active: plan.is_active !== false,
        is_custom: plan.price_cents == null,
      });
    } else {
      setForm({
        code: "",
        name: "",
        description: "",
        price: "",
        currency: "ETB",
        min_properties: "1",
        max_properties: "3",
        sort_order: "0",
        is_active: true,
        is_custom: false,
      });
    }
  }, [open, plan]);

  const setField = (key, value) =>
    setForm((prev) => ({
      ...prev,
      [key]: value,
    }));

  const handleSave = async () => {
    if (!form.name.trim()) {
      toast.error("Plan name is required");
      return;
    }
    const body = {
      code: form.code || form.name,
      name: form.name.trim(),
      description: form.description || null,
      currency: form.currency,
      min_properties: form.min_properties === "" ? null : Number(form.min_properties),
      max_properties: form.max_properties === "" ? null : Number(form.max_properties),
      sort_order: Number(form.sort_order) || 0,
      is_active: form.is_active,
      price: form.is_custom ? null : form.price,
    };

    try {
      const result = isEdit
        ? await updatePlan({ id: plan.id, ...body }).unwrap()
        : await createPlan(body).unwrap();
      if (result?.error) {
        toast.error("Could not save plan", {
          description: result?.message || "Please try again.",
        });
        return;
      }
      toast.success(result?.message || "Plan saved");
      onOpenChange?.(false);
    } catch (err) {
      toast.error("Could not save plan", {
        description: err?.data?.message || err?.message || "Please try again.",
      });
    }
  };

  const saving = creating || updating;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit plan" : "Create plan"}</DialogTitle>
          <DialogDescription>
            Set pricing and property limits. Currency is chosen by the
            administrator.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 py-2">
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-2">
              <Label>Name</Label>
              <Input
                value={form.name}
                onChange={(e) => setField("name", e.target.value)}
                placeholder="Starter"
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label>Code</Label>
              <Input
                value={form.code}
                onChange={(e) => setField("code", e.target.value)}
                placeholder="starter"
              />
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <Label>Description</Label>
            <Input
              value={form.description}
              onChange={(e) => setField("description", e.target.value)}
              placeholder="Best for small landlords"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-2">
              <Label>Currency</Label>
              <Select
                value={form.currency}
                onValueChange={(value) => {
                  if (value != null) setField("currency", value);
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
            <div className="flex flex-col gap-2">
              <Label>Monthly price</Label>
              <Input
                type="number"
                min="0"
                step="0.01"
                disabled={form.is_custom}
                value={form.price}
                onChange={(e) => setField("price", e.target.value)}
                placeholder="10"
              />
              <label className="flex items-center gap-2 text-xs text-muted-foreground">
                <input
                  type="checkbox"
                  checked={form.is_custom}
                  onChange={(e) => setField("is_custom", e.target.checked)}
                />
                Custom / Enterprise (no fixed price)
              </label>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="flex flex-col gap-2">
              <Label>Min properties</Label>
              <Input
                type="number"
                min="0"
                value={form.min_properties}
                onChange={(e) => setField("min_properties", e.target.value)}
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label>Max properties</Label>
              <Input
                type="number"
                min="0"
                value={form.max_properties}
                onChange={(e) => setField("max_properties", e.target.value)}
                placeholder="Unlimited if empty"
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label>Sort order</Label>
              <Input
                type="number"
                value={form.sort_order}
                onChange={(e) => setField("sort_order", e.target.value)}
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={form.is_active}
              onChange={(e) => setField("is_active", e.target.checked)}
            />
            Active (visible for landlord checkout)
          </label>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange?.(false)}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={saving}>
            {isEdit ? "Save changes" : "Create plan"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
