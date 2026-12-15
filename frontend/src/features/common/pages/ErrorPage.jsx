import { Link, useNavigate } from "react-router-dom";
import { HomeIcon, ArrowLeftIcon } from "lucide-react";

import { BrandLockup } from "@/components/common/BrandLogo";
import { Button } from "@/components/ui/button";

export default function ErrorPage({
  code = "404",
  title = "Page not found",
  message = "The page you are looking for might have been removed, had its name changed, or is temporarily unavailable.",
}) {
  const navigate = useNavigate();

  return (
    <div className="flex min-h-svh flex-col items-center justify-center bg-background-subtle px-4 py-16">
      <main className="flex w-full max-w-lg flex-col items-center gap-6 rounded-xl border bg-card p-6 text-center shadow-sm sm:p-10 dark:shadow-none">
        <Link to="/" className="rounded-md">
          <BrandLockup markClassName="h-9" nameClassName="text-xl" />
        </Link>
        <div className="flex flex-col gap-2">
          <p className="text-hero text-accent-text-large tabular-nums">{code}</p>
          <h1 className="text-h1">{title}</h1>
          <p className="text-muted-foreground">{message}</p>
        </div>
        <div className="flex w-full flex-col justify-center gap-3 sm:flex-row">
          <Button variant="outline" size="lg" onClick={() => navigate(-1)}>
            <ArrowLeftIcon />
            Go back
          </Button>
          <Button size="lg" onClick={() => navigate("/")}>
            <HomeIcon />
            Home
          </Button>
        </div>
      </main>
    </div>
  );
}
