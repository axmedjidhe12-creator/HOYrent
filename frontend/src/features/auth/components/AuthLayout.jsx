import { Link } from "react-router-dom";

import { BrandLockup } from "@/components/common/BrandLogo";
import { LanguageToggle } from "@/components/language-toggle";
import { ModeToggle } from "@/components/mode-toggle";
import { cn } from "@/lib/utils";

/** The centred card of every sign-in, sign-up and password page. */
export function AuthLayout({ title, description, className, children }) {
  return (
    <div className="relative flex min-h-svh flex-col items-center justify-center bg-background-subtle px-4 py-16">
      <div className="absolute top-4 right-4 flex gap-2">
        <LanguageToggle />
        <ModeToggle />
      </div>
      <main
        className={cn(
          "flex w-full max-w-md enter-rise flex-col gap-6 rounded-xl border bg-card p-6 text-card-foreground shadow-sm sm:p-8 dark:shadow-none",
          className
        )}
      >
        <Link to="/" className="self-center rounded-md">
          <BrandLockup markClassName="h-9" nameClassName="text-xl" />
        </Link>
        <div className="flex flex-col gap-1 text-center">
          <h1 className="text-h2">{title}</h1>
          <p className="text-sm text-balance text-muted-foreground">{description}</p>
        </div>
        {children}
      </main>
    </div>
  );
}

export function AuthLink({ className, ...props }) {
  return (
    <Link
      className={cn("font-medium text-accent-text underline-offset-4 hover:underline", className)}
      {...props}
    />
  );
}
