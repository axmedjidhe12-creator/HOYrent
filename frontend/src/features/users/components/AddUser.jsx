import { toast } from "sonner";
import { useCreateUserMutation } from "@/features/users/api/usersApiSlice";
import { UserForm } from "./UserForm";

export default function AddUser({ onSuccess }) {
  const [createUser, { isLoading }] = useCreateUserMutation();

  const handleSubmit = async (formData) => {
    try {
      const result = await createUser(formData).unwrap();
      if (result?.error) {
        toast.error("Could not create user", { description: result.message });
        return;
      }
      toast.success(result?.message || "User created successfully");
      onSuccess?.();
    } catch (err) {
      toast.error("Could not create user", {
        description: err?.data?.message || err?.message || "Please try again.",
      });
    }
  };

  return <UserForm mode="add" submitting={isLoading} onSubmit={handleSubmit} />;
}
