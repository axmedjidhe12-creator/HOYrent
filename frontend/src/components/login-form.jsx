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
import { ArrowRightIcon, EyeIcon, EyeOffIcon, LockIcon, UserIcon } from "lucide-react";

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
  const [showPassword, setShowPassword] = useState(false);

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
          <h1 className="font-heading text-2xl font-bold">Welcome back</h1>
          <p className="text-sm text-balance text-muted-foreground">
            Sign in to your {appName} account to continue
          </p>
        </div>
        <Field>
          <FieldLabel htmlFor="userOrEmail">Username or Email</FieldLabel>
          <div className="relative">
            <UserIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="userOrEmail"
              type="text"
              placeholder="Username or m@example.com"
              value={form.userOrEmail}
              onChange={handleChange}
              autoComplete="username"
              className="h-10 pl-9 transition-shadow focus-visible:shadow-md"
              required
            />
          </div>
        </Field>
        <Field>
          <div className="flex items-center">
            <FieldLabel htmlFor="password">Password</FieldLabel>
            <a
              href="#"
              className="ml-auto text-sm font-medium text-primary underline-offset-4 hover:underline"
            >
              Forgot your password?
            </a>
          </div>
          <div className="relative">
            <LockIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="password"
              type={showPassword ? "text" : "password"}
              placeholder="••••••••"
              value={form.password}
              onChange={handleChange}
              autoComplete="current-password"
              className="h-10 pr-10 pl-9 transition-shadow focus-visible:shadow-md"
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className="absolute top-1/2 right-2 flex size-7 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOffIcon className="size-4" /> : <EyeIcon className="size-4" />}
            </button>
          </div>
        </Field>
        {error ? <ErrorAlert description={error} /> : null}

        <Field>
          <Button
            type="submit"
            size="lg"
            className="group/signin hooy-shine h-11 text-sm font-semibold shadow-md shadow-primary/20 transition-all hover:-translate-y-px hover:shadow-lg"
            disabled={isLoading}
          >
            {isLoading ? (
              <Spinner />
            ) : (
              <>
                Sign in
                <ArrowRightIcon className="transition-transform group-hover/signin:translate-x-1" />
              </>
            )}
          </Button>
        </Field>
        <p className="text-center text-sm text-muted-foreground">
          Don&apos;t have an account?{" "}
          <Link
            to="/auth/signup"
            className="font-semibold text-primary underline-offset-4 hover:underline"
          >
            Sign up
          </Link>
        </p>
      </FieldGroup>
    </form>
  );
}
