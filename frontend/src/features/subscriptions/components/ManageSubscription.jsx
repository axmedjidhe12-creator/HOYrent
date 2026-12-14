import { toast } from "sonner";
import { ErrorAlert } from "@/components/error-alert";
import { Spinner } from "@/components/ui/spinner";
import {
  useGetSubscriptionPlansQuery,
  useGetSubscriptionsQuery,
  useUpdateSubscriptionMutation,
} from "@/features/subscriptions/api/subscriptionsApiSlice";
import { SubscriptionForm } from "./SubscriptionForm";

export default function ManageSubscription({ id, onSuccess, onCancel }) {
  const { data: subscriptions = [], isLoading, isError } = useGetSubscriptionsQuery();
  const { data: plans = [], isLoading: plansLoading } = useGetSubscriptionPlansQuery();
  const [updateSubscription, { isLoading: saving }] = useUpdateSubscriptionMutation();
  const subscription = (Array.isArray(subscriptions) ? subscriptions : []).find((s) => String(s.id) === String(id));

  const handleSubmit = async (body) => {
    try {
      const result = await updateSubscription(body).unwrap();
      if (result?.error) {
        toast.error("Could not update subscription", { description: result?.message || "Please try again." });
        return;
      }
      toast.success(result?.message || "Subscription updated");
      onSuccess?.();
    } catch (err) {
      toast.error("Could not update subscription", { description: err?.data?.message || err?.message || "Please try again." });
    }
  };

  if (isLoading || plansLoading) {
    return (
      <div className="flex justify-center py-12">
        <Spinner />
      </div>
    );
  }
  if (isError || !subscription) {
    return <ErrorAlert title="Subscription not found" description="Open it again from the subscriptions list." />;
  }
  return (
    <SubscriptionForm
      key={subscription.id}
      subscription={subscription}
      plans={Array.isArray(plans) ? plans : []}
      submitting={saving}
      onSubmit={handleSubmit}
      onCancel={onCancel}
    />
  );
}
