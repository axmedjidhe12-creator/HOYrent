import { useState } from "react";
import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import {
  selectCurrentToken,
  selectCurrentUser,
} from "@/features/auth/store/authSlice";
import { ModeToggle } from "@/components/mode-toggle";
import { BrandWordmark } from "@/components/common/BrandLogo";
import { Button } from "@/components/ui/button";
import { MenuIcon, XIcon } from "lucide-react";

const NAV_LINKS = [
  { label: "Home", href: "/#home" },
  { label: "How It Works", href: "/#how-it-works" },
  { label: "Verified Listings", href: "/listings", route: true },
  { label: "FAQ", href: "/#faq" },
];

export default function Navbar() {
  const token = useSelector(selectCurrentToken);
  const user = useSelector(selectCurrentUser);
  const isAuthenticated = Boolean(token && user);
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b bg-card/95 backdrop-blur">
      <div className="mx-auto flex h-18 max-w-7xl items-center justify-between px-4 sm:px-6">
        <Link
          to="/"
          className="flex items-center"
        >
          <BrandWordmark />
        </Link>

        <nav className="hidden items-center gap-8 md:flex">
          {NAV_LINKS.map((link) =>
            link.route ? (
              <Link
                key={link.label}
                to={link.href}
                className="text-sm font-medium text-muted-foreground transition-colors hover:text-primary"
              >
                {link.label}
              </Link>
            ) : (
              <a
                key={link.label}
                href={link.href}
                className="text-sm font-medium text-muted-foreground transition-colors hover:text-primary"
              >
                {link.label}
              </a>
            )
          )}
        </nav>

        <div className="flex items-center gap-2">
          <ModeToggle />
          {isAuthenticated ? (
            <Button nativeButton={false} render={<Link to="/dashboard" />}>
              Dashboard
            </Button>
          ) : (
            <>
              <Button
                variant="outline"
                nativeButton={false}
                render={<Link to="/auth/login" />}
                className="hidden text-primary sm:inline-flex"
              >
                Log in
              </Button>
              <Button
                variant="brand"
                nativeButton={false}
                render={<Link to="/auth/signup?role=landlord" />}
                className="hidden sm:inline-flex"
              >
                Get Verified
              </Button>
            </>
          )}
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            onClick={() => setOpen((prev) => !prev)}
            aria-label="Toggle menu"
          >
            {open ? <XIcon /> : <MenuIcon />}
          </Button>
        </div>
      </div>

      {open ? (
        <div className="border-t bg-card md:hidden">
          <nav className="mx-auto flex max-w-7xl flex-col px-4 py-3 sm:px-6">
            {NAV_LINKS.map((link) =>
              link.route ? (
                <Link
                  key={link.label}
                  to={link.href}
                  onClick={() => setOpen(false)}
                  className="py-2 text-sm font-medium text-muted-foreground hover:text-foreground"
                >
                  {link.label}
                </Link>
              ) : (
                <a
                  key={link.label}
                  href={link.href}
                  onClick={() => setOpen(false)}
                  className="py-2 text-sm font-medium text-muted-foreground hover:text-foreground"
                >
                  {link.label}
                </a>
              )
            )}
            {!isAuthenticated ? (
              <div className="mt-2 flex flex-col gap-2">
                <Button
                  variant="outline"
                  nativeButton={false}
                  render={<Link to="/auth/login" />}
                  onClick={() => setOpen(false)}
                >
                  Log in
                </Button>
                <Button
                  variant="brand"
                  nativeButton={false}
                  render={<Link to="/auth/signup" />}
                  onClick={() => setOpen(false)}
                >
                  Sign up
                </Button>
              </div>
            ) : null}
          </nav>
        </div>
      ) : null}
    </header>
  );
}
