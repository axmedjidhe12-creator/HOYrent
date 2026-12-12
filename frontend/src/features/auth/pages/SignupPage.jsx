import { SignupForm } from "@/components/signup-form";
import { AuthLayout } from "../components/AuthLayout";

export default function SignupPage() {
  return (
    <AuthLayout maxWidth="max-w-lg">
      <SignupForm />
    </AuthLayout>
  );
}
