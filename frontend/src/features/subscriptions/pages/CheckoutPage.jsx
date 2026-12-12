import { useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { ArrowLeftIcon, CreditCardIcon, ShieldCheckIcon } from "lucide-react";
import {
  useGetSubscriptionPlansQuery,
  useSubscribeWithPaymentMutation,
} from "@/features/subscriptions/api/subscriptionsApiSlice";
import { formatPlanPrice } from "@/features/subscriptions/utils/currencies";
import { PageContainer } from "@/components/common/PageContainer";
import { ContentPanel } from "@/components/common/ContentPanel";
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
import { Spinner } from "@/components/ui/spinner";
import { ErrorAlert } from "@/components/error-alert";

const PAYMENT_METHODS = [
  { value: "bank_transfer", label: "Bank transfer" },
  { value: "mobile_money", label: "Mobile money" },
  { value: "card_manual", label: "Card (manual confirmation)" },
  { value: "cash", label: "Cash" },
  { value: "other", label: "Other" },
];

export default function CheckoutPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const planId = Number(params.get("plan"));

  const { data: plans = [], isLoading: plansLoading, isError: plansError } =
    useGetSubscriptionPlansQuery();
  const [subscribeWithPayment, { isLoading: paying }] =
    useSubscribeWithPaymentMutation();

  const [paymentMethod, setPaymentMethod] = useState("bank_transfer");
  const [reference, setReference] = useState("");
  const [notes, setNotes] = useState("");

  const plan = useMemo(
    () => plans.find((p) => Number(p.id) === planId),
    [plans, planId]
  );

  if (plansError) {
    return (
      <ErrorAlert
        title="Checkout unavailable"
        description="We could not load the selected plan."
      />
    );
  }

  if (plansLoading) {
    return (
      <PageContainer variant="narrow">
        <div className="flex justify-center py-12">
          <Spinner />
        </div>
      </PageContainer>
    );
  }

  if (!planId || !plan) {
    return (
      <PageContainer variant="narrow">
        <ErrorAlert
          title="No plan selected"
          description="Choose a plan from the subscription page first."
        />
        <Button
          variant="outline"
          nativeButton={false}
          render={<Link to="/subscription" />}
        >
          Back to plans
        </Button>
      </PageContainer>
    );
  }

  if (plan.price_cents == null) {
    return (
      <PageContainer variant="narrow">
        <ErrorAlert
          title="Custom plan"
          description="This plan requires an administrator to assign pricing."
        />
        <Button
          variant="outline"
          nativeButton={false}
          render={<Link to="/subscription" />}
        >
          Back to plans
        </Button>
      </PageContainer>
    );
  }

  const handlePay = async () => {
    try {
      const result = await subscribeWithPayment({
        plan_id: plan.id,
        payment_method: paymentMethod,
        payment_reference: reference,
        notes,
      }).unwrap();
      if (result?.error) {
        toast.error("Could not submit payment", {
          description: result?.message || "Please try again.",
        });
        return;
      }
      toast.success(result?.message || "Payment submitted");
      navigate("/subscription");
    } catch (err) {
      toast.error("Could not submit payment", {
        description: err?.data?.message || err?.message || "Please try again.",
      });
    }
  };

  return (
    <PageContainer variant="narrow">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Checkout</h1>
          <p className="text-muted-foreground">
            Review the plan, then submit payment to subscribe. Nothing is sent
            until you confirm payment below.
          </p>
        </div>
        <Button variant="outline" onClick={() => navigate("/subscription")}>
          <ArrowLeftIcon />
          Back
        </Button>
      </div>

      <div className="grid gap-6">
        <ContentPanel title="Order summary">
          <div className="flex flex-col gap-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-medium">{plan.name}</p>
                <p className="text-sm text-muted-foreground">
                  {plan.description || "Monthly subscription"}
                </p>
              </div>
              <p className="text-lg font-semibold tabular-nums">
                {formatPlanPrice(plan.price_cents, plan.currency)}
              </p>
            </div>
            <div className="rounded-lg border bg-muted/40 px-3 py-2 text-sm text-muted-foreground">
              Billed in {plan.currency}. Selecting Subscribe only opened this
              page — your plan is sent when you submit payment.
            </div>
          </div>
        </ContentPanel>

        <ContentPanel
          title="Payment details"
          description="Submit payment to create your subscription request."
        >
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Label>Payment method</Label>
              <Select
                value={paymentMethod}
                onValueChange={(value) => {
                  if (value != null) setPaymentMethod(value);
                }}
                items={PAYMENT_METHODS}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select method" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {PAYMENT_METHODS.map((method) => (
                      <SelectItem key={method.value} value={method.value}>
                        {method.label}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>

            <div className="flex flex-col gap-2">
              <Label>Payment reference</Label>
              <Input
                value={reference}
                onChange={(e) => setReference(e.target.value)}
                placeholder="Transaction ID / receipt number"
              />
            </div>

            <div className="flex flex-col gap-2">
              <Label>Notes (optional)</Label>
              <Input
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Anything your admin should know"
              />
            </div>

            <div className="flex items-start gap-2 rounded-lg border px-3 py-2 text-sm text-muted-foreground">
              <ShieldCheckIcon className="mt-0.5 size-4 shrink-0" />
              Submitting payment creates your invoice and pending subscription.
              An admin confirms payment to activate listing access.
            </div>

            <Button
              className="w-full"
              disabled={paying}
              onClick={handlePay}
            >
              <CreditCardIcon />
              {paying ? "Submitting…" : "Submit payment"}
            </Button>
          </div>
        </ContentPanel>
      </div>
    </PageContainer>
  );
}
