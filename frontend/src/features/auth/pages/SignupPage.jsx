import { SignupForm } from "@/components/signup-form";
import { useAppName } from "@/hooks/useBranding";
import { AuthLayout } from "../components/AuthLayout";

export default function SignupPage() {
  const appName = useAppName();

  return (
    <AuthLayout
      className="max-w-lg"
      title="Create your account"
      description={`Join ${appName} to rent or list verified properties`}
    >
      <SignupForm />
    </AuthLayout>
  );
}
