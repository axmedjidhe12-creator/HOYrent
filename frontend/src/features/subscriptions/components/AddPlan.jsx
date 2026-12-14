import { toast } from "sonner";
import { useCreateSubscriptionPlanMutation } from "@/features/subscriptions/api/subscriptionsApiSlice";
import { PlanForm } from "./PlanForm";

export default function AddPlan({ onSuccess, onCancel }) {
  const [createPlan, { isLoading }] = useCreateSubscriptionPlanMutation();

  const handleSubmit = async (body) => {
    try {
      const result = await createPlan(body).unwrap();
      if (result?.error) {
        toast.error("Could not create plan", { description: result?.message || "Please try again." });
        return;
      }
      toast.success(result?.message || "Plan created");
      onSuccess?.();
    } catch (err) {
      toast.error("Could not create plan", { description: err?.data?.message || err?.message || "Please try again." });
    }
  };

  return <PlanForm submitLabel="Create plan" submitting={isLoading} onSubmit={handleSubmit} onCancel={onCancel} />;
}
