import LandingLayout from "./LandingLayout";
import PageHero from "./PageHero";

export default function ContentPage({ title, subtitle, eyebrow, children }) {
  return (
    <LandingLayout>
      <PageHero eyebrow={eyebrow} title={title} subtitle={subtitle} width="max-w-3xl" />

      <section className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6 md:py-14">
        <div className="hooy-rise flex flex-col gap-6 text-muted-foreground [&_h2]:font-heading [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:text-foreground [&_p]:leading-relaxed">
          {children}
        </div>
      </section>
    </LandingLayout>
  );
}
