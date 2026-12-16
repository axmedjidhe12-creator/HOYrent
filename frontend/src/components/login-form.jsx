import { useState } from "react";
import { useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useLoginMutation } from "@/features/auth/api/authApiSlice";
import { setCredentials } from "@/features/auth/store/authSlice";
import { setBranding } from "@/features/settings/store/brandingSlice";
import { ErrorAlert } from "@/components/error-alert";
import { AuthField } from "@/features/auth/components/AuthField";
import { AuthLink } from "@/features/auth/components/AuthLayout";
import { TestAccounts } from "@/features/auth/components/TestAccounts";
import { getFieldErrors } from "@/lib/formErrors";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Field, FieldGroup } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { useNavigation } from "@/config/navigation";

export function LoginForm({ className, ...props }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { initialPath } = useNavigation();
  const [login, { isLoading }] = useLoginMutation();
  const [form, setForm] = useState({
    userOrEmail: "",
    password: "",
    device: navigator.userAgent,
  });
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});

  const handleChange = (event) => {
    const { id, value } = event.target;
    setForm((prev) => ({ ...prev, [id]: value }));
    setFieldErrors((prev) => ({ ...prev, [id]: undefined }));
  };

  const fillIn = (account) => {
    setForm((prev) => ({ ...prev, ...account }));
    setFieldErrors({});
    setError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    const errors = getFieldErrors(event.currentTarget);
    setFieldErrors(errors);
    if (Object.keys(errors).length) return;

    try {
      const result = await login(form).unwrap();

      if (result?.error) {
        const message = result?.message || "Login failed";
        setError(message);
        toast.error("Login failed", { description: message });
        return;
      }

      if (!result?.accessToken || !result?.user) {
        const message = result?.message || "Login failed";
        setError(message);
        toast.error("Login failed", { description: message });
        return;
      }

      dispatch(
        setCredentials({
          user: result.user,
          accessToken: result.accessToken,
        })
      );
      if (result?.branding && !result.branding.error) {
        dispatch(setBranding(result.branding));
      }
      toast.success("Welcome back!", {
        description: `Signed in as ${result.user?.first_name || result.user?.username || "user"}.`,
      });
      
      // Navigate to the first permitted module directly to avoid 
      // "Access Denied" flashes if the dashboard is restricted.
      navigate(initialPath);
    } catch (err) {
      const message = err?.data?.message || err?.message || "Login failed";
      setError(message);
      toast.error("Login failed", { description: message });
    }
  };

  return (
    <form
      className={cn("flex flex-col gap-6", className)}
      onSubmit={handleSubmit}
      noValidate
      {...props}
    >
      <FieldGroup>
        <AuthField
          id="userOrEmail"
          label="Username or Email"
          placeholder="name@example.com"
          value={form.userOrEmail}
          onChange={handleChange}
          error={fieldErrors.userOrEmail}
          autoComplete="username"
          required
        />
        <AuthField
          id="password"
          type="password"
          label="Password"
          aside={
            <AuthLink to="/auth/forgot-password" className="text-sm">
              Forgot your password?
            </AuthLink>
          }
          value={form.password}
          onChange={handleChange}
          error={fieldErrors.password}
          autoComplete="current-password"
          required
        />
        {error ? <ErrorAlert title="Login failed" description={error} /> : null}
        <Field>
          <Button type="submit" size="lg" disabled={isLoading}>
            {isLoading ? <Spinner /> : null}
            Login
          </Button>
        </Field>
        <p className="text-center text-sm text-muted-foreground">
          Don&apos;t have an account?{" "}
          <AuthLink to="/auth/signup">Sign up</AuthLink>
        </p>
        <TestAccounts onSelect={fillIn} />
      </FieldGroup>
    </form>
  );
}
