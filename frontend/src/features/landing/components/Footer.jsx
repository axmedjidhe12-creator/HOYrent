import { Link } from "react-router-dom";
import { BrandWordmark } from "@/components/common/BrandLogo";
import { useAppName, useAppTagline } from "@/hooks/useBranding";

const FOOTER_COLUMNS = [
  {
    title: "Platform",
    links: [
      { label: "Browse listings", to: "/listings" },
      { label: "How it works", to: "/#how-it-works", hash: true },
      { label: "FAQ", to: "/#faq", hash: true },
      { label: "For landlords", to: "/auth/signup?role=landlord" },
    ],
  },
  {
    title: "Company & Legal",
    links: [
      { label: "About Us", to: "/about" },
      { label: "Contact", to: "/contact" },
      { label: "Privacy Policy", to: "/privacy" },
      { label: "Terms of Service", to: "/terms" },
    ],
  },
];

const linkClass =
  "text-sm text-white/75 transition-colors hover:text-white";

export default function Footer() {
  const year = new Date().getFullYear();
  const appName = useAppName();
  const tagline = useAppTagline();

  return (
    <footer className="bg-[#1E3A5F] text-white">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-4">
        <div className="flex flex-col gap-4 md:col-span-2">
          <BrandWordmark inverted />
          <p className="max-w-sm text-sm text-white/75">
            {tagline || "Verified home rentals"}. &ldquo;Hooy&rdquo; means home.
          </p>
        </div>

        {FOOTER_COLUMNS.map((column) => (
          <nav key={column.title} className="flex flex-col gap-2.5">
            <h3 className="mb-1 text-sm font-semibold text-white">
              {column.title}
            </h3>
            {column.links.map((link) =>
              link.hash ? (
                <a key={link.label} href={link.to} className={linkClass}>
                  {link.label}
                </a>
              ) : (
                <Link key={link.label} to={link.to} className={linkClass}>
                  {link.label}
                </Link>
              )
            )}
          </nav>
        ))}
      </div>

      <div className="border-t border-white/15 py-4">
        <p className="mx-auto max-w-7xl px-4 text-center text-xs text-white/70 sm:px-6">
          © {year} {appName}. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
