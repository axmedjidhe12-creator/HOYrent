import { toast } from "sonner";
import { useCreateClientMutation } from "@/features/clients/api/clientsApiSlice";
import { ClientForm } from "./ClientForm";

export default function AddClient({ onSuccess }) {
  const [createClient, { isLoading: isCreating }] = useCreateClientMutation();

  const handleSubmit = async (payload) => {
    try {
      const result = await createClient(payload).unwrap();
      if (result?.error || result?.message !== "Successfully Created") {
        toast.error("Could not create client", {
          description: result?.message || "Please try again.",
        });
        return;
      }
      toast.success(result?.message || "Client created successfully");
      onSuccess?.();
    } catch (err) {
      toast.error("Could not create client", {
        description: err?.data?.message || err?.message || "Please try again.",
      });
    }
  };

  return (
    <ClientForm
      mode="add"
      submitting={isCreating}
      onSubmit={handleSubmit}
    />
  );
}
