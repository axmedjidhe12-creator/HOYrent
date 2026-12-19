import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useSelector } from "react-redux";
import {
  selectCurrentToken,
  selectCurrentUser,
} from "@/features/auth/store/authSlice";
import { LanguageToggle } from "@/components/language-toggle";
import { ModeToggle } from "@/components/mode-toggle";
import { BrandLockup } from "@/components/common/BrandLogo";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { MenuIcon } from "lucide-react";

const NAV_LINKS = [
  { label: "Home", href: "/#home" },
  { label: "How It Works", href: "/#how-it-works" },
  { label: "Verified Listings", href: "/listings", route: true },
  { label: "FAQ", href: "/#faq" },
];

/** Section links follow the hash; page links also cover the pages below them. */
function isActiveLink(link, { pathname, hash }) {
  if (link.route) return pathname === link.href || pathname.startsWith(`${link.href}/`);
  return pathname === "/" && `/${hash || "#home"}` === link.href;
}

function NavItem({ link, active, ...props }) {
  const current = active ? (link.route ? "page" : "location") : undefined;
  return link.route ? (
    <Link to={link.href} aria-current={current} {...props}>
      {link.label}
    </Link>
  ) : (
    <a href={link.href} aria-current={current} {...props}>
      {link.label}
    </a>
  );
}

export default function Navbar() {
  const location = useLocation();
  const token = useSelector(selectCurrentToken);
  const user = useSelector(selectCurrentUser);
  const isAuthenticated = Boolean(token && user);
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 h-16 border-b bg-background/90 backdrop-blur">
      <div className="mx-auto flex h-full max-w-page items-center justify-between px-4 sm:px-6">
        <Link
          to="/"
          className="flex items-center gap-2 font-semibold text-foreground"
        >
          <BrandLockup />
        </Link>

        <nav className="hidden h-full items-center gap-6 md:flex" aria-label="Main">
          {NAV_LINKS.map((link) => (
            <NavItem
              key={link.label}
              link={link}
              active={isActiveLink(link, location)}
              className="flex h-full items-center border-y-2 border-transparent text-sm font-medium text-muted-foreground transition-colors hover:text-foreground aria-[current]:border-b-primary aria-[current]:text-foreground"
            />
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <LanguageToggle />
          <ModeToggle />
          {/* On phones the dashboard link is in the menu: the Somali word is too wide for the bar. */}
          {isAuthenticated ? (
            <Button
              size="lg"
              variant="secondary"
              nativeButton={false}
              render={<Link to="/dashboard" />}
              className="hidden sm:inline-flex"
            >
              Dashboard
            </Button>
          ) : (
            <>
              <Button
                size="lg"
                variant="ghost"
                nativeButton={false}
                render={<Link to="/auth/login" />}
                className="hidden sm:inline-flex"
              >
                Log in
              </Button>
              <Button
                size="lg"
                nativeButton={false}
                variant="secondary"
                render={<Link to="/auth/signup?role=landlord" />}
                className="hidden sm:inline-flex"
              >
                Get Verified
              </Button>
            </>
          )}
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger
              render={
                <Button variant="ghost" size="icon" className="md:hidden" aria-label="Open menu" />
              }
            >
              <MenuIcon />
            </SheetTrigger>
            <SheetContent side="right">
              <SheetHeader className="border-b">
                <SheetTitle>
                  <BrandLockup />
                </SheetTitle>
                <SheetDescription className="sr-only">Site menu</SheetDescription>
              </SheetHeader>
              <nav className="flex flex-col gap-1 px-2" aria-label="Mobile">
                {NAV_LINKS.map((link) => (
                  <NavItem
                    key={link.label}
                    link={link}
                    active={isActiveLink(link, location)}
                    onClick={() => setOpen(false)}
                    className="flex min-h-11 items-center rounded-r-md border-l-2 border-transparent px-3 text-base font-medium text-muted-foreground transition-colors hover:bg-muted-surface hover:text-foreground aria-[current]:border-primary aria-[current]:bg-muted-surface aria-[current]:text-foreground"
                  />
                ))}
              </nav>
              {isAuthenticated ? (
                <SheetFooter className="sm:hidden">
                  <Button
                    size="lg"
                    nativeButton={false}
                    render={<Link to="/dashboard" />}
                    onClick={() => setOpen(false)}
                  >
                    Dashboard
                  </Button>
                </SheetFooter>
              ) : (
                <SheetFooter>
                  <Button
                    size="lg"
                    variant="outline"
                    nativeButton={false}
                    render={<Link to="/auth/login" />}
                    onClick={() => setOpen(false)}
                  >
                    Log in
                  </Button>
                  <Button
                    size="lg"
                    nativeButton={false}
                    render={<Link to="/auth/signup" />}
                    onClick={() => setOpen(false)}
                  >
                    Sign up
                  </Button>
                </SheetFooter>
              )}
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
