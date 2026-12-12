import { LoginForm } from "@/components/login-form";
import { AuthLayout } from "../components/AuthLayout";

export default function LoginPage() {
  return (
    <AuthLayout maxWidth="max-w-md">
      <LoginForm />
    </AuthLayout>
  );
}
