import { toast } from "sonner";
import {
  useGetPropertyQuery,
  useUpdatePropertyMutation,
} from "@/features/properties/api/propertiesApiSlice";
import { Spinner } from "@/components/ui/spinner";
import { ErrorAlert } from "@/components/error-alert";
import { PropertyForm } from "./PropertyForm";

export default function EditProperty({ propertyId, onSuccess }) {
  const {
    data: property,
    isLoading,
    isError,
  } = useGetPropertyQuery(propertyId, { skip: !propertyId });
  const [updateProperty, { isLoading: isUpdating }] = useUpdatePropertyMutation();

  const handleSubmit = async (payload) => {
    try {
      const result = await updateProperty(payload).unwrap();
      if (result?.error || result?.message !== "Successfully Updated") {
        toast.error("Could not update property", {
          description: result?.message || "Please try again.",
        });
        return;
      }
      toast.success(result?.message || "Property updated");
      onSuccess?.();
    } catch (err) {
      toast.error("Could not update property", {
        description: err?.data?.message || err?.message || "Please try again.",
      });
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <Spinner />
      </div>
    );
  }

  if (isError || !property || property.error) {
    return (
      <ErrorAlert
        title="Failed to load property"
        description={property?.message || "We could not load this property."}
      />
    );
  }

  return (
    <PropertyForm
      mode="edit"
      initialProperty={property}
      submitting={isUpdating}
      onSubmit={handleSubmit}
    />
  );
}
