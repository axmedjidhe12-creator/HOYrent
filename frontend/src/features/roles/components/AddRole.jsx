import { toast } from "sonner";
import {
  useCreateRoleMutation,
  useGetRolesQuery,
} from "@/features/roles/api/rolesApiSlice";
import { Spinner } from "@/components/ui/spinner";
import { RoleForm } from "./RoleForm";

export default function AddRole({ onSuccess }) {
  const { data: roles = [], isLoading } = useGetRolesQuery();
  const [createRole, { isLoading: isCreating }] = useCreateRoleMutation();

  const handleSubmit = async (payload) => {
    try {
      const result = await createRole(payload).unwrap();
      if (result?.error || result?.message !== "Successfully Created") {
        toast.error("Could not create role", {
          description: result?.message || "Please try again.",
        });
        return;
      }
      toast.success(result?.message || "Role created successfully");
      onSuccess?.();
    } catch (err) {
      toast.error("Could not create role", {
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

  return (
    <RoleForm
      mode="add"
      roles={roles}
      submitting={isCreating}
      onSubmit={handleSubmit}
    />
  );
}
