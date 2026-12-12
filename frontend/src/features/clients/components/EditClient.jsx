import { toast } from "sonner";
import {
  useGetClientQuery,
  useUpdateClientMutation,
} from "@/features/clients/api/clientsApiSlice";
import { Spinner } from "@/components/ui/spinner";
import { ErrorAlert } from "@/components/error-alert";
import { ClientForm } from "./ClientForm";

export default function EditClient({ clientId, onSuccess }) {
  const {
    data: client,
    isLoading,
    isError,
  } = useGetClientQuery(clientId, { skip: !clientId });
  const [updateClient, { isLoading: isUpdating }] = useUpdateClientMutation();

  const handleSubmit = async (payload) => {
    try {
      const result = await updateClient(payload).unwrap();
      if (result?.error || result?.message !== "Successfully Updated") {
        toast.error("Could not update client", {
          description: result?.message || "Please try again.",
        });
        return;
      }
      toast.success(result?.message || "Client updated successfully");
      onSuccess?.();
    } catch (err) {
      toast.error("Could not update client", {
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

  if (isError || !client) {
    return (
      <ErrorAlert
        title="Failed to load client"
        description="We could not load this client's details. Please try again."
      />
    );
  }

  return (
    <ClientForm
      mode="edit"
      initialClient={client}
      submitting={isUpdating}
      onSubmit={handleSubmit}
    />
  );
}
