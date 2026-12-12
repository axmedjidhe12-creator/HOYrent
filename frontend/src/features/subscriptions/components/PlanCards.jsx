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
  onSubscribe, // navigate only — must not call billing APIs
}) {
  const selfServePlans = plans.filter(
    (plan) => plan.is_active !== false && plan.price_cents != null
  );
  const enterprisePlans = plans.filter(
    (plan) => plan.is_active !== false && plan.price_cents == null
  );
  const visible = [...selfServePlans, ...enterprisePlans];

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      {visible.map((plan, index) => {
        const isCurrent = currentPlanCode === plan.code;
        const isCustom = plan.price_cents == null;
        const featured = !isCustom && index === 1;

        return (
          <div
            key={plan.id}
            className={[
              "relative flex flex-col gap-5 rounded-xl border p-6 transition-shadow",
              featured ? "border-primary shadow-md lg:-translate-y-1" : "",
              highlightedPlanId === plan.id ? "ring-2 ring-primary/40" : "",
            ].join(" ")}
          >
            {featured ? (
              <Badge className="absolute -top-2.5 left-4 gap-1">
                <SparklesIcon className="size-3" />
                Popular
              </Badge>
            ) : null}

            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-lg font-semibold tracking-tight">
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
              <p className="text-3xl font-semibold tracking-tight tabular-nums">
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
                <CheckIcon className="size-4 shrink-0 text-primary" />
                Monthly subscription billing
              </li>
              <li className="flex items-center gap-2">
                <CheckIcon className="size-4 shrink-0 text-primary" />
                {isCustom
                  ? "Contact admin for custom pricing"
                  : "Opens checkout · plan sent on payment submit"}
              </li>
              <li className="flex items-center gap-2">
                <CheckIcon className="size-4 shrink-0 text-primary" />
                Billed in {plan.currency || "ETB"}
              </li>
            </ul>

            {canManage ? (
              <div className="mt-auto pt-2">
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
