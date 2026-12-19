import * as React from "react";
import { toast } from "sonner";
import { useSelector } from "react-redux";
import { SchemaForm } from "@/components/common/SchemaForm";
import { buildInitialFormData } from "@/components/common/schemaFormData";
import { selectCurrentUser } from "@/features/auth/store/authSlice";
import { useChangePasswordMutation } from "@/features/profile/api/profileApiSlice";

const schema = {
  old_password: {
    type: "password",
    label: "Current Password",
    placeholder: "Enter current password",
    group: 1,
    required: true,
  },
  password: {
    type: "password",
    label: "New Password",
    placeholder: "At least 6 characters",
    group: 1,
    required: true,
  },
  confirm_password: {
    type: "confirm_password",
    label: "Confirm New Password",
    placeholder: "Re-enter new password",
    group: 1,
    required: true,
    referName: "password",
  },
};

const groups = [
  {
    id: 1,
    name: "Change Password",
    description: "Use a strong password you do not reuse elsewhere.",
  },
];

export function ChangePasswordForm() {
  const user = useSelector(selectCurrentUser);
  const [changePassword, { isLoading }] = useChangePasswordMutation();
  const [formData, setFormData] = React.useState(() =>
    buildInitialFormData(schema)
  );

  const handleSubmit = async () => {
    if (!user?.id) {
      toast.error("You must be signed in to change your password");
      return;
    }

    try {
      const result = await changePassword({
        id: user.id,
        old_password: formData.old_password.value,
        password: formData.password.value,
      }).unwrap();

      if (result?.error || result?.incorrectOldPassword) {
        toast.error("Could not change password", {
          description:
            result?.message || "Current password is incorrect. Please try again.",
        });
        return;
      }

      toast.success(result?.message || "Password updated successfully");
      setFormData(buildInitialFormData(schema));
    } catch (err) {
      toast.error("Could not change password", {
        description: err?.data?.message || err?.message || "Please try again.",
      });
    }
  };

  return (
    <SchemaForm
      schema={schema}
      groups={groups}
      formData={formData}
      setFormData={setFormData}
      onSubmit={handleSubmit}
      submitLabel="Update Password"
      loading={isLoading}
    />
  );
}
