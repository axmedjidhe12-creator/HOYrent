import { useState } from "react";
import { useDispatch } from "react-redux";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useLoginMutation } from "@/features/auth/api/authApiSlice";
import { setCredentials } from "@/features/auth/store/authSlice";
import { setBranding } from "@/features/settings/store/brandingSlice";
import { ErrorAlert } from "@/components/error-alert";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { useNavigation } from "@/config/navigation";
import { useAppName } from "@/hooks/useBranding";

export function LoginForm({ className, ...props }) {
  const appName = useAppName();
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

  const handleChange = (event) => {
    const { id, value } = event.target;
    setForm((prev) => ({ ...prev, [id]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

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
      {...props}
    >
      <FieldGroup>
        <div className="flex flex-col items-center gap-1 text-center">
          <h1 className="text-2xl font-bold">Login to your account</h1>
          <p className="text-sm text-balance text-muted-foreground">
            Enter your credentials below to access {appName}
          </p>
        </div>
        <Field>
          <FieldLabel htmlFor="userOrEmail">Username or Email</FieldLabel>
          <Input
            id="userOrEmail"
            type="text"
            placeholder="m@example.com"
            value={form.userOrEmail}
            onChange={handleChange}
            autoComplete="username"
            required
          />
        </Field>
        <Field>
          <div className="flex items-center">
            <FieldLabel htmlFor="password">Password</FieldLabel>
            <a
              href="#"
              className="ml-auto text-sm underline-offset-4 hover:underline"
            >
              Forgot your password?
            </a>
          </div>
          <Input
            id="password"
            type="password"
            value={form.password}
            onChange={handleChange}
            autoComplete="current-password"
            required
          />
        </Field>
        <Field>
          <Button type="submit" disabled={isLoading}>
            {isLoading ? <Spinner /> : "Login"}
          </Button>
        </Field>
        <p className="text-center text-sm text-muted-foreground">
          Don&apos;t have an account?{" "}
          <Link
            to="/auth/signup"
            className="underline underline-offset-4 hover:text-foreground"
          >
            Sign up
          </Link>
        </p>
      </FieldGroup>
    </form>
  );
}
