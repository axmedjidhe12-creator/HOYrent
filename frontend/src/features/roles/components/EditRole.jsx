import { toast } from "sonner";
import {
  useGetRolesQuery,
  useUpdateRoleMutation,
} from "@/features/roles/api/rolesApiSlice";
import { Spinner } from "@/components/ui/spinner";
import { ErrorAlert } from "@/components/error-alert";
import { RoleForm } from "./RoleForm";

export default function EditRole({ roleId, onSuccess }) {
  const { data: roles = [], isLoading, isError } = useGetRolesQuery();
  const [updateRole, { isLoading: isUpdating }] = useUpdateRoleMutation();

  const role = roles.find((r) => String(r.id) === String(roleId));

  const handleSubmit = async (payload) => {
    try {
      const result = await updateRole(payload).unwrap();
      if (result?.error || result?.message !== "Successfully Updated") {
        toast.error("Could not update role", {
          description: result?.message || "Please try again.",
        });
        return;
      }
      toast.success(result?.message || "Role updated successfully", {
        description:
          "Users of this role inherit the new permissions. They may need to refresh/login to update their session.",
      });
      onSuccess?.();
    } catch (err) {
      toast.error("Could not update role", {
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

  if (isError || !role) {
    return (
      <ErrorAlert
        title="Failed to load role"
        description="We could not load this role's details. Please try again."
      />
    );
  }

  return (
    <RoleForm
      mode="edit"
      initialRole={role}
      roles={roles}
      submitting={isUpdating}
      onSubmit={handleSubmit}
    />
  );
}
