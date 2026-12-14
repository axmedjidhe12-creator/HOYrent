import { toast } from "sonner";
import { ErrorAlert } from "@/components/error-alert";
import { Spinner } from "@/components/ui/spinner";
import {
  useGetSubscriptionPlansQuery,
  useUpdateSubscriptionPlanMutation,
} from "@/features/subscriptions/api/subscriptionsApiSlice";
import { PlanForm } from "./PlanForm";

export default function EditPlan({ id, onSuccess, onCancel }) {
  const { data: plans = [], isLoading, isError } = useGetSubscriptionPlansQuery();
  const [updatePlan, { isLoading: saving }] = useUpdateSubscriptionPlanMutation();
  const plan = (Array.isArray(plans) ? plans : []).find((p) => String(p.id) === String(id));

  const handleSubmit = async (body) => {
    try {
      const result = await updatePlan({ id: plan.id, ...body }).unwrap();
      if (result?.error) {
        toast.error("Could not save plan", { description: result?.message || "Please try again." });
        return;
      }
      toast.success(result?.message || "Plan saved");
      onSuccess?.();
    } catch (err) {
      toast.error("Could not save plan", { description: err?.data?.message || err?.message || "Please try again." });
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <Spinner />
      </div>
    );
  }
  if (isError || !plan) {
    return <ErrorAlert title="Plan not found" description="Open the plan again from the plans list." />;
  }
  return <PlanForm key={plan.id} plan={plan} submitLabel="Save changes" submitting={saving} onSubmit={handleSubmit} onCancel={onCancel} />;
}
