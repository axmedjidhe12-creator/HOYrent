import { useDispatch, useSelector } from "react-redux";
import { toast } from "sonner";
import {
  useGetUserQuery,
  useUpdateUserMutation,
} from "@/features/users/api/usersApiSlice";
import { useRefreshTokenMutation } from "@/features/auth/api/authApiSlice";
import {
  setCredentials,
  updateUser as updateAuthUser,
  selectCurrentUser,
} from "@/features/auth/store/authSlice";
import { Spinner } from "@/components/ui/spinner";
import { ErrorAlert } from "@/components/error-alert";
import { UserForm } from "./UserForm";

export default function EditUser({ userId, onSuccess }) {
  const dispatch = useDispatch();
  const currentUser = useSelector(selectCurrentUser);
  const {
    data: user,
    isLoading,
    isError,
  } = useGetUserQuery(userId, { skip: !userId });
  const [updateUser, { isLoading: isUpdating }] = useUpdateUserMutation();
  const [refreshToken] = useRefreshTokenMutation();

  const handleSubmit = async (formData) => {
    try {
      const result = await updateUser(formData).unwrap();
      if (result?.error) {
        toast.error("Could not update user", { description: result.message });
        return;
      }

      // If editing self, apply permissions immediately then refresh the session
      // so JWT + localStorage stay in sync with the DB.
      if (String(userId) === String(currentUser?.id)) {
        if (result?.user) {
          dispatch(
            updateAuthUser({
              ...result.user,
              permissions: result.user.permissions ?? currentUser.permissions,
              role: result.user.roles?.role ?? result.user.role ?? currentUser.role,
              role_id: result.user.role_id ?? currentUser.role_id,
            })
          );
        }

        try {
          const refreshResult = await refreshToken().unwrap();
          if (refreshResult?.accessToken && refreshResult?.user) {
            dispatch(
              setCredentials({
                user: refreshResult.user,
                accessToken: refreshResult.accessToken,
              })
            );
          }
          toast.success("Profile and permissions updated");
        } catch (refreshErr) {
          console.error("Failed to refresh session after update", refreshErr);
          toast.success(result?.message || "User updated successfully");
        }
      } else {
        toast.success(result?.message || "User updated successfully");
      }

      onSuccess?.();
    } catch (err) {
      toast.error("Could not update user", {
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

  if (isError || !user) {
    return (
      <ErrorAlert
        title="Failed to load user"
        description="We could not load this user's details. Please try again."
      />
    );
  }

  return (
    <UserForm
      mode="edit"
      initialUser={user}
      submitting={isUpdating}
      onSubmit={handleSubmit}
    />
  );
}
