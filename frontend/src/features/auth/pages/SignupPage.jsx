import { Link } from "react-router-dom";
import { BrandLogo, BrandName } from "@/components/common/BrandLogo";
import { SignupForm } from "@/components/signup-form";
import { ModeToggle } from "@/components/mode-toggle";

export default function SignupPage() {

  return (
    <div className="relative flex min-h-svh flex-col items-center justify-center gap-6 bg-muted/40 p-6 md:p-10">
      <div className="absolute top-4 right-4">
        <ModeToggle />
      </div>
      <div className="flex w-full max-w-md flex-col gap-6">
        <Link to="/" className="flex items-center gap-2 self-center font-medium">
          <BrandLogo className="size-6" />
          <BrandName />
        </Link>
        <SignupForm />
      </div>
    </div>
  );
}
