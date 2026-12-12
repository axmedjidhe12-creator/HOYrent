import { toast } from "sonner";
import {
  useGetLandlordQuery,
  useUpdateLandlordMutation,
} from "@/features/landlords/api/landlordsApiSlice";
import { Spinner } from "@/components/ui/spinner";
import { ErrorAlert } from "@/components/error-alert";
import { LandlordForm } from "./LandlordForm";

export default function EditLandlord({ landlordId, onSuccess }) {
  const {
    data: landlord,
    isLoading,
    isError,
  } = useGetLandlordQuery(landlordId, { skip: !landlordId });
  const [updateLandlord, { isLoading: isUpdating }] = useUpdateLandlordMutation();

  const handleSubmit = async (payload) => {
    try {
      const result = await updateLandlord(payload).unwrap();
      if (result?.error || result?.message !== "Successfully Updated") {
        toast.error("Could not update landlord profile", {
          description: result?.message || "Please try again.",
        });
        return;
      }
      toast.success(result?.message || "Landlord profile updated");
      onSuccess?.();
    } catch (err) {
      toast.error("Could not update landlord profile", {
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

  if (isError || !landlord || landlord.error) {
    return (
      <ErrorAlert
        title="Failed to load landlord"
        description={landlord?.message || "We could not load this landlord profile."}
      />
    );
  }

  return (
    <LandlordForm
      mode="edit"
      initialLandlord={landlord}
      submitting={isUpdating}
      onSubmit={handleSubmit}
    />
  );
}
