import { useAppName } from "@/hooks/useBranding";
import { ShieldCheck, ListChecks, Users2 } from "lucide-react";
import ContentPage from "../components/ContentPage";

const VALUES = [
  {
    icon: ShieldCheck,
    title: "Verification First",
    description:
      "Every landlord and property is inspected and verified before it reaches a tenant.",
  },
  {
    icon: ListChecks,
    title: "Radical Transparency",
    description:
      "Our first-come rental queue shows your exact position—no hidden lists or favoritism.",
  },
  {
    icon: Users2,
    title: "Built for Trust",
    description:
      "We connect genuine tenants with genuine landlords, removing fraud from the rental journey.",
  },
];

export default function AboutPage() {
  const appName = useAppName();

  return (
    <ContentPage
      eyebrow="About us"
      title={`About ${appName}`}
      subtitle="Your trusted path to a verified rental home."
    >
      <p>
        {appName} was built to solve a simple but painful problem: renting a
        home should not be a gamble. Too many tenants lose money and time to
        fraudulent listings and unfair processes. We set out to change that by
        making verification and transparency the foundation of every rental.
      </p>
      <p>
        We verify landlords and inspect properties before they are listed, then
        give every applicant a fair, visible place in line through our
        transparent rental queue. The result is a rental experience built on
        trust—for tenants and landlords alike.
      </p>

      <div className="grid gap-4 sm:grid-cols-3">
        {VALUES.map((value) => (
          <div key={value.title} className="rounded-xl border bg-card p-5 transition-all hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md">
            <div className="mb-3 flex size-10 items-center justify-center rounded-lg bg-primary text-white [&_svg]:text-brand">
              <value.icon className="size-5" />
            </div>
            <h2 className="text-base">{value.title}</h2>
            <p className="mt-1 text-sm">{value.description}</p>
          </div>
        ))}
      </div>
    </ContentPage>
  );
}
