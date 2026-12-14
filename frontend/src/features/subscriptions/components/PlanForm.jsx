import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ContentPanel } from "@/components/common/ContentPanel";
import { SUBSCRIPTION_CURRENCIES } from "@/features/subscriptions/utils/currencies";

const NEW_PLAN = {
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
};

function planToForm(plan) {
  if (!plan) return NEW_PLAN;
  return {
    code: plan.code || "",
    name: plan.name || "",
    description: plan.description || "",
    price: plan.price_cents != null ? String(Number(plan.price_cents) / 100) : "",
    currency: plan.currency || "ETB",
    min_properties: plan.min_properties != null ? String(plan.min_properties) : "",
    max_properties: plan.max_properties != null ? String(plan.max_properties) : "",
    sort_order: String(plan.sort_order ?? 0),
    is_active: plan.is_active !== false,
    is_custom: plan.price_cents == null,
  };
}

/** Plan form shared by the add and edit pages. `onSubmit` receives the request body. */
export function PlanForm({ plan = null, submitting = false, submitLabel = "Save", onSubmit, onCancel }) {
  const [form, setForm] = useState(() => planToForm(plan));
  const setField = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!form.name.trim()) {
      toast.error("Plan name is required");
      return;
    }
    onSubmit({
      code: form.code || form.name,
      name: form.name.trim(),
      description: form.description || null,
      currency: form.currency,
      min_properties: form.min_properties === "" ? null : Number(form.min_properties),
      max_properties: form.max_properties === "" ? null : Number(form.max_properties),
      sort_order: Number(form.sort_order) || 0,
      is_active: form.is_active,
      price: form.is_custom ? null : form.price,
    });
  };

  return (
    <ContentPanel title="Plan details">
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-2">
            <Label>Name</Label>
            <Input value={form.name} onChange={(e) => setField("name", e.target.value)} placeholder="Starter" />
          </div>
          <div className="flex flex-col gap-2">
            <Label>Code</Label>
            <Input value={form.code} onChange={(e) => setField("code", e.target.value)} placeholder="starter" />
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <Label>Description</Label>
          <Input value={form.description} onChange={(e) => setField("description", e.target.value)} placeholder="Best for small landlords" />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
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
              <input type="checkbox" checked={form.is_custom} onChange={(e) => setField("is_custom", e.target.checked)} />
              Custom / Enterprise (no fixed price)
            </label>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div className="flex flex-col gap-2">
            <Label>Min properties</Label>
            <Input type="number" min="0" value={form.min_properties} onChange={(e) => setField("min_properties", e.target.value)} />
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
            <Input type="number" value={form.sort_order} onChange={(e) => setField("sort_order", e.target.value)} />
          </div>
        </div>

        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={form.is_active} onChange={(e) => setField("is_active", e.target.checked)} />
          Active (visible for landlord checkout)
        </label>

        <div className="flex justify-end gap-2 border-t pt-4">
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit" disabled={submitting}>
            {submitting ? <Spinner /> : null}
            {submitLabel}
          </Button>
        </div>
      </form>
    </ContentPanel>
  );
}
