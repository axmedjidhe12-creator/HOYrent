import { cn } from "@/lib/utils";

/**
 * Navy page header used across the public pages (listings, about, contact,
 * terms, privacy) so they match the landing page hero.
 */
export default function PageHero({ eyebrow, title, subtitle, children, className, width = "max-w-7xl" }) {
  return (
    <section className={cn("relative overflow-hidden bg-[#1E3A5F] text-white", className)}>
      <div className="pointer-events-none absolute -top-20 -left-16 size-72 rounded-full bg-[#F07C22]/15 blur-3xl" />
      <svg
        className="pointer-events-none absolute -right-8 -bottom-6 hidden opacity-10 md:block"
        width="320"
        height="140"
        viewBox="0 0 320 140"
        fill="none"
        aria-hidden="true"
      >
        <path d="M20 120L160 18L300 120" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M235 72V34H260V90" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      </svg>

      <div className={cn("hooy-rise relative mx-auto px-4 py-12 sm:px-6 md:py-16", width)}>
        {eyebrow ? (
          <p className="text-xs font-semibold tracking-wider text-[#F07C22] uppercase">{eyebrow}</p>
        ) : null}
        <h1 className="mt-1 font-heading text-3xl font-bold tracking-tight text-balance sm:text-4xl">
          {title}
        </h1>
        {subtitle ? <p className="mt-2 max-w-2xl text-white/80">{subtitle}</p> : null}
        {children}
      </div>
    </section>
  );
}
