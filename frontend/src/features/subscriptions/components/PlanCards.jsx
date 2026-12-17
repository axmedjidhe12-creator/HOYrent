import { useState } from "react";
import { CheckIcon, SparklesIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  formatPlanPrice,
  formatPropertyLimit,
} from "@/features/subscriptions/utils/currencies";

export function PlanCards({
  plans = [],
  currentPlanCode,
  canManage = false,
  highlightedPlanId,
  selectedPlanId, // marked at first: the plan the landlord has or is waiting for
  onSubscribe, // navigate only — must not call billing APIs
}) {
  const selfServePlans = plans.filter(
    (plan) => plan.is_active !== false && plan.price_cents != null
  );
  const enterprisePlans = plans.filter(
    (plan) => plan.is_active !== false && plan.price_cents == null
  );
  const visible = [...selfServePlans, ...enterprisePlans];
  // Picking a card only moves the yellow mark; Subscribe still opens checkout.
  const [pickedId, setPickedId] = useState(null);
  const markedId = pickedId ?? selectedPlanId;

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      {visible.map((plan, index) => {
        const isCurrent = currentPlanCode === plan.code;
        const isCustom = plan.price_cents == null;
        const featured = !isCustom && index === 1;
        const marked = markedId === plan.id;

        return (
          <div
            key={plan.id}
            className={[
              "relative flex flex-col gap-5 surface-card p-6 transition-shadow",
              featured ? "border-primary shadow-md lg:-translate-y-1" : "",
              highlightedPlanId === plan.id ? "ring-2 ring-primary/40" : "",
              marked ? "border-highlight ring-2 ring-highlight" : "",
            ].join(" ")}
          >
            {/* The whole card picks the plan; the Subscribe button sits above it. */}
            <button
              type="button"
              aria-pressed={marked}
              aria-label={`Choose ${plan.name}`}
              className="absolute inset-0 cursor-pointer rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              onClick={() => setPickedId(plan.id)}
            />
            {marked ? (
              <span className="absolute -top-3 right-4 inline-flex items-center gap-1 rounded-full bg-highlight px-2.5 py-0.5 text-xs font-semibold text-highlight-foreground shadow-sm">
                <CheckIcon className="size-3.5" strokeWidth={3} />
                Selected
              </span>
            ) : null}
            {featured ? (
              <Badge className="absolute -top-2.5 left-4 gap-1">
                <SparklesIcon className="size-3" />
                Popular
              </Badge>
            ) : null}

            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-h3">
                  {plan.name}
                </h3>
                {isCurrent ? <Badge variant="secondary">Current</Badge> : null}
              </div>
              <p className="text-sm text-muted-foreground min-h-10">
                {plan.description ||
                  formatPropertyLimit(plan.min_properties, plan.max_properties)}
              </p>
            </div>

            <div>
              <p className="text-stat tabular-nums">
                {isCustom
                  ? "Custom"
                  : formatPlanPrice(plan.price_cents, plan.currency)}
                {!isCustom ? (
                  <span className="text-sm font-normal text-muted-foreground">
                    {" "}
                    / month
                  </span>
                ) : null}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                {formatPropertyLimit(plan.min_properties, plan.max_properties)}
              </p>
            </div>

            <ul className="flex flex-col gap-2 text-sm text-muted-foreground">
              <li className="flex items-center gap-2">
                <CheckIcon className="size-4 shrink-0 text-accent-text" />
                Monthly subscription billing
              </li>
              <li className="flex items-center gap-2">
                <CheckIcon className="size-4 shrink-0 text-accent-text" />
                {isCustom
                  ? "Contact admin for custom pricing"
                  : "Opens checkout · plan sent on payment submit"}
              </li>
              <li className="flex items-center gap-2">
                <CheckIcon className="size-4 shrink-0 text-accent-text" />
                Billed in {plan.currency || "ETB"}
              </li>
            </ul>

            {canManage ? (
              <div className="relative mt-auto pt-2">
                {isCustom ? (
                  <Button variant="outline" className="w-full" disabled>
                    Contact admin
                  </Button>
                ) : (
                  <Button
                    className="w-full"
                    variant={featured ? "default" : "outline"}
                    disabled={isCurrent}
                    onClick={() => onSubscribe?.(plan)}
                  >
                    {isCurrent ? "Current plan" : "Subscribe"}
                  </Button>
                )}
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
