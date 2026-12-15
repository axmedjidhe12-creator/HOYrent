import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";

import { ErrorAlert } from "@/components/error-alert";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { getFieldErrors } from "@/lib/formErrors";
import { useSetNewPasswordMutation } from "../api/authApiSlice";
import { AuthField } from "../components/AuthField";
import { AuthLayout, AuthLink } from "../components/AuthLayout";

/** Opened from the reset link: /auth/reset-password?token=... */
export default function ResetPasswordPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const resetToken = searchParams.get("token");
  const [savePassword, { isLoading }] = useSetNewPasswordMutation();
  const [form, setForm] = useState({ password: "", confirmPassword: "" });
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState(resetToken ? "" : "This reset link is not complete.");

  const handleChange = ({ target: { id, value } }) => {
    setForm((current) => ({ ...current, [id]: value }));
    setFieldErrors((current) => ({ ...current, [id]: undefined }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const errors = getFieldErrors(event.currentTarget);
    // The same rules as on the sign-up page.
    if (!errors.password && form.password.length < 6) {
      errors.password = "Password must be at least 6 characters.";
    } else if (!errors.confirmPassword && form.password !== form.confirmPassword) {
      errors.confirmPassword = "Passwords do not match.";
    }
    setFieldErrors(errors);
    if (Object.keys(errors).length) return;

    setError("");
    try {
      const result = await savePassword({ newPassword: form.password, resetToken }).unwrap();
      if (result?.error) {
        setError(result.message || "This reset link no longer works.");
        return;
      }
      toast.success("Password changed", { description: "You can now log in with it." });
      navigate("/auth/login");
    } catch (err) {
      setError(err?.data?.message || "We could not change your password. Please try again.");
    }
  };

  return (
    <AuthLayout title="Choose a new password" description="Use at least 6 characters.">
      <form className="flex flex-col gap-5" onSubmit={handleSubmit} noValidate>
        {error ? <ErrorAlert title="Password not changed" description={error} /> : null}
        <AuthField
          id="password"
          type="password"
          label="New password"
          autoComplete="new-password"
          value={form.password}
          onChange={handleChange}
          error={fieldErrors.password}
          required
        />
        <AuthField
          id="confirmPassword"
          type="password"
          label="Confirm new password"
          autoComplete="new-password"
          value={form.confirmPassword}
          onChange={handleChange}
          error={fieldErrors.confirmPassword}
          required
        />
        <Button type="submit" size="lg" disabled={isLoading || !resetToken}>
          {isLoading ? <Spinner /> : null}
          Change password
        </Button>
        <p className="text-center text-sm">
          <AuthLink to="/auth/forgot-password">Ask for a new link</AuthLink>
        </p>
      </form>
    </AuthLayout>
  );
}
