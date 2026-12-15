import { Link } from "react-router-dom";
import { BrandLockup } from "@/components/common/BrandLogo";
import { useAppName } from "@/hooks/useBranding";

const FOOTER_LINKS = [
  { label: "About Us", to: "/about" },
  { label: "Contact", to: "/contact" },
  { label: "Privacy Policy", to: "/privacy" },
  { label: "Terms of Service", to: "/terms" },
];

export default function Footer() {
  const year = new Date().getFullYear();
  const appName = useAppName();

  return (
    <footer className="theme-dark border-t bg-background text-foreground">
      <div className="mx-auto flex max-w-page flex-col gap-4 px-4 py-8 sm:px-6 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-2 font-semibold text-foreground">
          <BrandLockup />
        </div>

        <nav className="flex flex-wrap gap-x-6 gap-y-2" aria-label="Footer">
          {FOOTER_LINKS.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className="text-sm text-foreground-secondary transition-colors hover:text-foreground"
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </div>

      <div className="border-t py-4">
        <p className="mx-auto max-w-page px-4 text-center text-xs text-muted-foreground sm:px-6">
          © {year} {appName}. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
