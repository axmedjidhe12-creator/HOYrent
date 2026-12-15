import { useState } from "react";
import { useDispatch } from "react-redux";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { Home, ShieldCheck } from "lucide-react";

import { useRegisterMutation } from "@/features/auth/api/authApiSlice";
import { setCredentials } from "@/features/auth/store/authSlice";
import { setBranding } from "@/features/settings/store/brandingSlice";
import { ErrorAlert } from "@/components/error-alert";
import { AuthField } from "@/features/auth/components/AuthField";
import { AuthLink } from "@/features/auth/components/AuthLayout";
import { getFieldErrors } from "@/lib/formErrors";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { PhoneNumberField } from "@/components/common/PhoneNumberField";
import { useNavigation } from "@/config/navigation";
import { useAppName } from "@/hooks/useBranding";

const ROLE_OPTIONS = [
  {
    value: "tenant",
    label: "I'm a Tenant",
    description: "Find and queue for verified homes",
    icon: Home,
  },
  {
    value: "landlord",
    label: "I'm a Landlord",
    description: "List and manage verified properties",
    icon: ShieldCheck,
  },
];

export function SignupForm({ className, ...props }) {
  const appName = useAppName();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { initialPath } = useNavigation();
  const [searchParams] = useSearchParams();
  const [register, { isLoading }] = useRegisterMutation();

  const initialRole = searchParams.get("role") === "landlord" ? "landlord" : "tenant";

  const [role, setRole] = useState(initialRole);
  const [form, setForm] = useState({
    first_name: "",
    last_name: "",
    username: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
    device: navigator.userAgent,
  });
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});

  const handleChange = (event) => {
    const { id, value } = event.target;
    setForm((prev) => ({ ...prev, [id]: value }));
    setFieldErrors((prev) => ({ ...prev, [id]: undefined }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    const errors = getFieldErrors(event.currentTarget);
    if (!errors.password && form.password.length < 6) {
      errors.password = "Password must be at least 6 characters.";
    } else if (!errors.confirmPassword && form.password !== form.confirmPassword) {
      errors.confirmPassword = "Passwords do not match.";
    }
    setFieldErrors(errors);
    if (Object.keys(errors).length) return;

    try {
      const { confirmPassword, ...payload } = form;
      const result = await register({ ...payload, role }).unwrap();

      if (result?.error) {
        const message = result?.message || "Registration failed";
        setError(message);
        toast.error("Registration failed", { description: message });
        return;
      }

      if (!result?.accessToken || !result?.user) {
        const message = result?.message || "Registration failed";
        setError(message);
        toast.error("Registration failed", { description: message });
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
      toast.success("Account created!", {
        description: `Welcome to ${appName}, ${result.user?.first_name || "there"}.`,
      });
      navigate(initialPath);
    } catch (err) {
      const message = err?.data?.message || err?.message || "Registration failed";
      setError(message);
      toast.error("Registration failed", { description: message });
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
        <div className="grid grid-cols-2 gap-3">
          {ROLE_OPTIONS.map((option) => {
            const active = role === option.value;
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => setRole(option.value)}
                className={cn(
                  "flex flex-col items-start gap-1 rounded-lg border p-3 text-left transition-colors",
                  active
                    ? "border-primary bg-accent-subtle ring-1 ring-primary"
                    : "hover:bg-muted-surface"
                )}
                aria-pressed={active}
              >
                <option.icon
                  className={cn(
                    "size-5",
                    active ? "text-accent-text" : "text-muted-foreground"
                  )}
                />
                <span className="text-sm font-medium">{option.label}</span>
                <span className="text-xs text-foreground-secondary">
                  {option.description}
                </span>
              </button>
            );
          })}
        </div>

        <div className="grid gap-5 sm:grid-cols-2 sm:gap-3">
          <AuthField
            id="first_name"
            label="First name"
            value={form.first_name}
            onChange={handleChange}
            error={fieldErrors.first_name}
            autoComplete="given-name"
            required
          />
          <AuthField
            id="last_name"
            label="Last name"
            value={form.last_name}
            onChange={handleChange}
            error={fieldErrors.last_name}
            autoComplete="family-name"
            required
          />
        </div>

        <AuthField
          id="username"
          label="Username"
          value={form.username}
          onChange={handleChange}
          error={fieldErrors.username}
          autoComplete="username"
          required
        />
        <AuthField
          id="email"
          type="email"
          label="Email"
          placeholder="name@example.com"
          value={form.email}
          onChange={handleChange}
          error={fieldErrors.email}
          autoComplete="email"
          required
        />

        <Field>
          <FieldLabel htmlFor="phone">Phone number</FieldLabel>
          <PhoneNumberField
            id="phone"
            value={form.phone}
            onChange={(value) => setForm((prev) => ({ ...prev, phone: value }))}
          />
        </Field>

        <div className="grid gap-5 sm:grid-cols-2 sm:gap-3">
          <AuthField
            id="password"
            type="password"
            label="Password"
            value={form.password}
            onChange={handleChange}
            error={fieldErrors.password}
            autoComplete="new-password"
            required
          />
          <AuthField
            id="confirmPassword"
            type="password"
            label="Confirm password"
            value={form.confirmPassword}
            onChange={handleChange}
            error={fieldErrors.confirmPassword}
            autoComplete="new-password"
            required
          />
        </div>

        {error ? <ErrorAlert title="Registration failed" description={error} /> : null}

        <Field>
          <Button type="submit" size="lg" disabled={isLoading}>
            {isLoading ? <Spinner /> : null}
            Create account
          </Button>
        </Field>

        <p className="text-center text-sm text-muted-foreground">
          Already have an account?{" "}
          <AuthLink to="/auth/login">Sign in</AuthLink>
        </p>
      </FieldGroup>
    </form>
  );
}
