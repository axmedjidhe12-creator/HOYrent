import { toast } from "sonner";
import { useCreatePropertyMutation } from "@/features/properties/api/propertiesApiSlice";
import { PropertyForm } from "./PropertyForm";

export default function AddProperty({ onSuccess, disabled = false }) {
  const [createProperty, { isLoading: isCreating }] = useCreatePropertyMutation();

  const handleSubmit = async (payload) => {
    if (disabled) {
      toast.error("Subscription limit reached", {
        description: "Upgrade your plan to add more properties.",
      });
      return;
    }
    try {
      const result = await createProperty(payload).unwrap();
      if (result?.error || !result?.message?.includes("Successfully")) {
        toast.error("Could not create property", {
          description: result?.message || "Please try again.",
        });
        return;
      }
      toast.success(result?.message || "Property submitted for verification");
      onSuccess?.();
    } catch (err) {
      toast.error("Could not create property", {
        description: err?.data?.message || err?.message || "Please try again.",
      });
    }
  };

  return (
    <PropertyForm
      mode="add"
      submitting={isCreating || disabled}
      onSubmit={handleSubmit}
    />
  );
}
