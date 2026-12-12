import { Link } from "react-router-dom";
import { ShieldCheckIcon, ListOrderedIcon, BadgeCheckIcon } from "lucide-react";

import { BrandLogo, BrandWordmark } from "@/components/common/BrandLogo";
import { ModeToggle } from "@/components/mode-toggle";
import { useAppTagline } from "@/hooks/useBranding";
import { cn } from "@/lib/utils";

const TRUST_POINTS = [
  { icon: ShieldCheckIcon, text: "Every landlord and property is verified" },
  { icon: ListOrderedIcon, text: "Fair, transparent rental queues" },
  { icon: BadgeCheckIcon, text: "No hidden brokers, no fraud" },
];

/** Stagger helper: delay in ms for the rise-in animation. */
const delay = (ms) => ({ animationDelay: `${ms}ms` });

/** Roofline + keyhole from the logo. The roof draws itself, then the keyhole glows. */
function HouseKeyIllustration({ className }) {
  return (
    <svg viewBox="0 0 320 220" fill="none" aria-hidden="true" className={cn("hooy-draw", className)}>
      <path
        className="hooy-stroke"
        d="M30 120L160 22L290 120"
        stroke="#FFFFFF"
        strokeOpacity="0.9"
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        className="hooy-stroke"
        style={{ animationDelay: "500ms" }}
        d="M222 66V34H246V84"
        stroke="#FFFFFF"
        strokeOpacity="0.9"
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <g className="hooy-key">
        <circle cx="160" cy="118" r="20" fill="#F07C22" />
        <path d="M150 134L144 182H176L170 134H150Z" fill="#F07C22" />
      </g>
      <rect x="70" y="204" width="180" height="5" rx="2.5" fill="#F07C22" fillOpacity="0.8" />
    </svg>
  );
}

/**
 * Split auth layout: navy brand panel on the left (large screens),
 * form card on the right. Used by the login and signup pages.
 */
export function AuthLayout({ children, maxWidth = "max-w-sm" }) {
  const tagline = useAppTagline();

  return (
    <div className="grid min-h-svh lg:grid-cols-[minmax(420px,5fr)_7fr]">
      {/* Brand panel */}
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-[#1E3A5F] p-10 text-white lg:flex xl:p-14">
        {/* soft glows */}
        <div className="hooy-float pointer-events-none absolute -top-24 -left-24 size-80 rounded-full bg-[#F07C22]/20 blur-3xl" />
        <div className="hooy-float-slow pointer-events-none absolute -right-32 bottom-10 size-96 rounded-full bg-[#4F7CAC]/30 blur-3xl" />
        <svg
          className="pointer-events-none absolute -right-16 -bottom-10 opacity-[0.06]"
          width="420"
          height="200"
          viewBox="0 0 320 140"
          fill="none"
          aria-hidden="true"
        >
          <path d="M20 120L160 18L300 120" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>

        <Link to="/" aria-label="Go to home page" className="hooy-rise relative w-fit">
          <BrandWordmark inverted />
        </Link>

        <div className="relative flex flex-col items-start gap-8">
          <HouseKeyIllustration className="w-60 xl:w-72" />
          <div className="hooy-rise flex flex-col gap-3" style={delay(250)}>
            <h2 className="font-heading text-3xl leading-tight font-bold text-balance xl:text-4xl">
              Your trusted home, <span className="text-[#F07C22]">verified.</span>
            </h2>
            <p className="max-w-md text-white/75">
              {tagline || "Verified home rentals"}. &ldquo;Hooy&rdquo; means home.
            </p>
          </div>
          <ul className="flex flex-col gap-3">
            {TRUST_POINTS.map((point, index) => (
              <li
                key={point.text}
                className="hooy-rise flex items-center gap-3 text-sm text-white/85"
                style={delay(450 + index * 120)}
              >
                <span className="flex size-8 items-center justify-center rounded-lg bg-white/10 ring-1 ring-white/10">
                  <point.icon className="size-4 text-[#F07C22]" />
                </span>
                {point.text}
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-white/50">
          © {new Date().getFullYear()} All rights reserved.
        </p>
      </aside>

      {/* Form side */}
      <main className="relative flex flex-col overflow-hidden bg-background">
        {/* dotted pattern + soft brand glows */}
        <div
          className="pointer-events-none absolute inset-0 opacity-60 dark:opacity-30"
          style={{
            backgroundImage:
              "radial-gradient(circle at 1px 1px, color-mix(in srgb, var(--primary) 14%, transparent) 1px, transparent 0)",
            backgroundSize: "22px 22px",
            maskImage: "radial-gradient(ellipse at center, black 30%, transparent 75%)",
            WebkitMaskImage: "radial-gradient(ellipse at center, black 30%, transparent 75%)",
          }}
        />
        <div className="hooy-float pointer-events-none absolute top-1/4 -right-24 size-72 rounded-full bg-brand/10 blur-3xl" />
        <div className="hooy-float-slow pointer-events-none absolute bottom-0 left-10 size-72 rounded-full bg-primary/10 blur-3xl" />

        <div className="relative flex items-center justify-between p-4 sm:p-6">
          <Link to="/" aria-label="Go to home page" className="lg:invisible">
            <BrandWordmark />
          </Link>
          <ModeToggle />
        </div>

        <div className="relative flex flex-1 items-center justify-center px-4 pb-10 sm:px-6">
          <div
            className={cn(
              "hooy-rise relative w-full overflow-hidden rounded-2xl border bg-card/95 p-6 shadow-xl shadow-primary/5 backdrop-blur-sm sm:p-8",
              maxWidth
            )}
            style={delay(120)}
          >
            {/* brand accent bar */}
            <div className="absolute inset-x-0 top-0 h-1 bg-linear-to-r from-primary via-brand to-primary" />
            <div className="mb-6 flex justify-center">
              <BrandLogo className="size-12 rounded-xl shadow-md shadow-primary/20" />
            </div>
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}
