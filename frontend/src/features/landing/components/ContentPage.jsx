import LandingLayout from "./LandingLayout";

export default function ContentPage({ title, subtitle, children }) {
  return (
    <LandingLayout>
      <section className="border-b bg-linear-to-b from-background-subtle to-background">
        <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
          <h1 className="text-h1">{title}</h1>
          {subtitle ? (
            <p className="mt-2 text-muted-foreground">{subtitle}</p>
          ) : null}
        </div>
      </section>

      <section className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
        <div className="flex flex-col gap-6 text-muted-foreground [&_h2]:text-h2 [&_h2]:text-foreground [&_p]:leading-relaxed">
          {children}
        </div>
      </section>
    </LandingLayout>
  );
}
