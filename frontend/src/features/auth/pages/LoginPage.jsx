import { LoginForm } from "@/components/login-form";
import { useAppName } from "@/hooks/useBranding";
import { AuthLayout } from "../components/AuthLayout";

export default function LoginPage() {
  const appName = useAppName();

  return (
    <AuthLayout
      title="Login to your account"
      description={`Enter your credentials below to access ${appName}`}
    >
      <LoginForm />
    </AuthLayout>
  );
}
