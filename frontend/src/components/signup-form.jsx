import { useState } from "react";
import { useDispatch } from "react-redux";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { Home, ShieldCheck } from "lucide-react";

import { useRegisterMutation } from "@/features/auth/api/authApiSlice";
import { setCredentials } from "@/features/auth/store/authSlice";
import { setBranding } from "@/features/settings/store/brandingSlice";
import { ErrorAlert } from "@/components/error-alert";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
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

  const handleChange = (event) => {
    const { id, value } = event.target;
    setForm((prev) => ({ ...prev, [id]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (form.password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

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
      {...props}
    >
      <FieldGroup>
        <div className="flex flex-col items-center gap-1 text-center">
          <h1 className="font-heading text-2xl font-bold">Create your account</h1>
          <p className="text-sm text-balance text-muted-foreground">
            Join {appName} to rent or list verified properties
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {ROLE_OPTIONS.map((option) => {
            const active = role === option.value;
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => setRole(option.value)}
                className={cn(
                  "flex flex-col items-start gap-1 rounded-lg border p-3 text-left transition-all hover:-translate-y-0.5 hover:shadow-sm",
                  active
                    ? "border-brand bg-brand/5 ring-1 ring-brand"
                    : "hover:bg-muted"
                )}
                aria-pressed={active}
              >
                <option.icon
                  className={cn(
                    "size-5",
                    active ? "text-brand" : "text-muted-foreground"
                  )}
                />
                <span className="text-sm font-medium">{option.label}</span>
                <span className="text-xs text-muted-foreground">
                  {option.description}
                </span>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Field>
            <FieldLabel htmlFor="first_name">First name</FieldLabel>
            <Input
              id="first_name"
              type="text"
              value={form.first_name}
              onChange={handleChange}
              autoComplete="given-name"
              required
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="last_name">Last name</FieldLabel>
            <Input
              id="last_name"
              type="text"
              value={form.last_name}
              onChange={handleChange}
              autoComplete="family-name"
              required
            />
          </Field>
        </div>

        <Field>
          <FieldLabel htmlFor="username">Username</FieldLabel>
          <Input
            id="username"
            type="text"
            value={form.username}
            onChange={handleChange}
            autoComplete="username"
            required
          />
        </Field>

        <Field>
          <FieldLabel htmlFor="email">Email</FieldLabel>
          <Input
            id="email"
            type="email"
            placeholder="m@example.com"
            value={form.email}
            onChange={handleChange}
            autoComplete="email"
            required
          />
        </Field>

        <Field>
          <FieldLabel htmlFor="phone">Phone number</FieldLabel>
          <PhoneNumberField
            id="phone"
            value={form.phone}
            onChange={(value) => setForm((prev) => ({ ...prev, phone: value }))}
          />
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field>
            <FieldLabel htmlFor="password">Password</FieldLabel>
            <Input
              id="password"
              type="password"
              value={form.password}
              onChange={handleChange}
              autoComplete="new-password"
              required
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="confirmPassword">Confirm password</FieldLabel>
            <Input
              id="confirmPassword"
              type="password"
              value={form.confirmPassword}
              onChange={handleChange}
              autoComplete="new-password"
              required
            />
          </Field>
        </div>

        {error ? <ErrorAlert description={error} /> : null}

        <Field>
          <Button
            type="submit"
            size="lg"
            className="hooy-shine h-11 text-sm font-semibold shadow-md shadow-primary/20 transition-all hover:-translate-y-px hover:shadow-lg"
            disabled={isLoading}
          >
            {isLoading ? <Spinner /> : "Create account"}
          </Button>
        </Field>

        <p className="text-center text-sm text-muted-foreground">
          Already have an account?{" "}
          <Link to="/auth/login" className="font-semibold text-primary underline-offset-4 hover:underline">
            Sign in
          </Link>
        </p>
      </FieldGroup>
    </form>
  );
}
