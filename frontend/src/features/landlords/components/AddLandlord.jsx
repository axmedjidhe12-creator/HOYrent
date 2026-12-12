import { toast } from "sonner";
import { useCreateLandlordMutation } from "@/features/landlords/api/landlordsApiSlice";
import { LandlordForm } from "./LandlordForm";

export default function AddLandlord({ onSuccess }) {
  const [createLandlord, { isLoading: isCreating }] = useCreateLandlordMutation();

  const handleSubmit = async (payload) => {
    try {
      const result = await createLandlord(payload).unwrap();
      if (result?.error || !result?.message?.includes("Successfully")) {
        toast.error("Could not create landlord profile", {
          description: result?.message || "Please try again.",
        });
        return;
      }
      toast.success(result?.message || "Landlord profile submitted");
      onSuccess?.();
    } catch (err) {
      toast.error("Could not create landlord profile", {
        description: err?.data?.message || err?.message || "Please try again.",
      });
    }
  };

  return (
    <LandlordForm
      mode="add"
      submitting={isCreating}
      onSubmit={handleSubmit}
    />
  );
}
