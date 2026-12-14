import { useState } from "react";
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

const STATUSES = [
  { label: "Pending", value: "pending" },
  { label: "Active", value: "active" },
  { label: "Trialing", value: "trialing" },
  { label: "Cancelled", value: "cancelled" },
];

/** Assign a plan, status and price to a landlord subscription. */
export function SubscriptionForm({ subscription, plans = [], submitting = false, onSubmit, onCancel }) {
  const [planId, setPlanId] = useState(String(subscription.plan_id || subscription.SubscriptionPlan?.id || ""));
  const [status, setStatus] = useState(subscription.status || "active");
  const [currency, setCurrency] = useState(subscription.currency || "ETB");
  const [customPrice, setCustomPrice] = useState(
    subscription.custom_price_cents != null ? String(Number(subscription.custom_price_cents) / 100) : ""
  );
  const [notes, setNotes] = useState(subscription.notes || "");

  const selectedPlan = plans.find((p) => String(p.id) === String(planId));
  const isEnterprise = selectedPlan?.code === "enterprise";

  const handleSubmit = (event) => {
    event.preventDefault();
    onSubmit({
      id: subscription.id,
      plan_id: Number(planId),
      status,
      currency,
      notes: notes || null,
      custom_price_cents: isEnterprise && customPrice !== "" ? Math.round(Number(customPrice) * 100) : null,
    });
  };

  return (
    <ContentPanel title="Subscription">
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div className="grid gap-3 sm:grid-cols-2">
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
              items={STATUSES}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {STATUSES.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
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
              <Input type="number" min="0" step="0.01" value={customPrice} onChange={(e) => setCustomPrice(e.target.value)} placeholder="e.g. 100" />
            </div>
          ) : null}
        </div>

        <div className="flex flex-col gap-2">
          <Label>Notes</Label>
          <Input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Optional admin notes" />
        </div>

        <div className="flex justify-end gap-2 border-t pt-4">
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit" disabled={submitting || !planId}>
            {submitting ? <Spinner /> : null}
            Save
          </Button>
        </div>
      </form>
    </ContentPanel>
  );
}
