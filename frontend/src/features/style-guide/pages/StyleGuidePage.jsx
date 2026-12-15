import { Link } from "react-router-dom";

import { BrandLockup } from "@/components/common/BrandLogo";
import { ModeToggle } from "@/components/mode-toggle";
import { ComponentShowcase } from "../components/ComponentShowcase";

/** Every shared component and its states, in light and dark side by side. */
export default function StyleGuidePage() {
  return (
    <div className="min-h-svh bg-background text-foreground">
      <header className="sticky top-0 z-40 border-b bg-background/90 backdrop-blur">
        <div className="flex h-16 items-center justify-between px-4 sm:px-6">
          <Link to="/">
            <BrandLockup />
          </Link>
          <ModeToggle />
        </div>
      </header>
      <main className="flex flex-col gap-6 px-4 py-8 sm:px-6">
        <div>
          <h1 className="text-h1">Style guide</h1>
          <p className="text-muted-foreground">
            Shared components and their states. Menus, dialogs and messages open in the theme chosen above.
          </p>
        </div>
        <div className="grid gap-6 xl:grid-cols-2">
          {["light", "dark"].map((theme) => (
            <section
              key={theme}
              aria-label={`${theme} theme`}
              className={`theme-${theme} min-w-0 rounded-lg border bg-background p-4 text-foreground sm:p-6`}
            >
              <h2 className="mb-6 text-h2 capitalize">{theme}</h2>
              <ComponentShowcase />
            </section>
          ))}
        </div>
      </main>
    </div>
  );
}
