import { Link } from "react-router-dom";
import { Building2 } from "lucide-react";
import { SignupForm } from "@/components/signup-form";
import { ModeToggle } from "@/components/mode-toggle";
import { useAppName } from "@/hooks/useBranding";

export default function SignupPage() {
  const appName = useAppName();

  return (
    <div className="relative flex min-h-svh flex-col items-center justify-center gap-6 bg-muted/40 p-6 md:p-10">
      <div className="absolute top-4 right-4">
        <ModeToggle />
      </div>
      <div className="flex w-full max-w-md flex-col gap-6">
        <Link to="/" className="flex items-center gap-2 self-center font-medium">
          <div className="flex size-6 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <Building2 className="size-4" />
          </div>
          {appName}
        </Link>
        <SignupForm />
      </div>
    </div>
  );
}
