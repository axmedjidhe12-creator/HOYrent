import { toast } from "sonner";
import { InfoIcon } from "lucide-react";
import { useSelector } from "react-redux";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { selectCurrentPermissions } from "@/features/auth/store/authSlice";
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
  // Administrators verify homes themselves, so the server does not send their edits for review.
  const isAdmin = useSelector(selectCurrentPermissions).includes("Manage Clients");

  const handleSubmit = async (payload) => {
    try {
      const result = await updateProperty(payload).unwrap();
      if (result?.error || result?.message !== "Successfully Updated") {
        toast.error("Could not update property", {
          description: result?.message || "Please try again.",
        });
        return;
      }
      if (result.review) {
        toast.success("Property updated", {
          description: "Tenants will see it again once it is verified.",
        });
      } else {
        toast.success(result?.message || "Property updated");
      }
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
    <div className="flex flex-col gap-4">
      {property.is_verified && !isAdmin ? (
        <Alert role="note">
          <InfoIcon />
          <AlertDescription>
            {"This home is verified. If you change its details or photos, it is checked again before tenants see it."}
          </AlertDescription>
        </Alert>
      ) : null}
      <PropertyForm
        mode="edit"
        initialProperty={property}
        submitting={isUpdating}
        onSubmit={handleSubmit}
      />
    </div>
  );
}
