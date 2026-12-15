import { useSelector } from "react-redux";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  ShieldCheck,
  Search,
  ListChecks,
  KeyRound,
  Users2,
} from "lucide-react";

import { selectCurrentToken, selectCurrentUser } from "@/features/auth/store/authSlice";
import { useAppName } from "@/hooks/useBranding";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
} from "@/components/ui/accordion";
import { BrandLogo } from "@/components/common/BrandLogo";
import LandingLayout from "../components/LandingLayout";
import { PropertySearchBar } from "../components/PropertySearchBar";
import { PropertyCard } from "../components/PropertyCard";
import { HeroVisual } from "../components/HeroVisual";
import { useGetPublicPropertiesQuery } from "../api/publicPropertiesApiSlice";

const HOW_IT_WORKS = [
  {
    icon: Search,
    title: "Search Verified Homes",
    description:
      "Browse listings that have been inspected and verified, so every property you see is real and available.",
  },
  {
    icon: ListChecks,
    title: "Join a Transparent Queue",
    description:
      "Apply and join a first-come queue. Your position is always visible—no hidden favoritism, no fraud.",
  },
  {
    icon: KeyRound,
    title: "Move In With Confidence",
    description:
      "Connect directly with verified landlords once you reach the front of the queue and secure your home.",
  },
];

const FAQS = [
  {
    question: "What does “verified” mean on HooyRent?",
    answer:
      "Every landlord and property goes through an inspection and verification process before being listed. This protects tenants from fraud and guarantees the listing is genuine.",
  },
  {
    question: "How does the rental queue work?",
    answer:
      "When you apply for a property, you join a transparent, first-come queue. You can see your exact position and how many applicants are ahead of you. You may queue for up to five properties at a time.",
  },
  {
    question: "Is it free for tenants?",
    answer:
      "Yes. Browsing verified listings and joining queues is completely free for tenants. You only deal with verified landlords.",
  },
  {
    question: "I'm a landlord. How do I list my property?",
    answer:
      "Create an account, complete landlord verification, and submit your property for inspection. Once verified, your listing goes live to thousands of trusted tenants.",
  },
];

export default function LandingPage() {
  const token = useSelector(selectCurrentToken);
  const user = useSelector(selectCurrentUser);
  const isAuthenticated = Boolean(token && user);
  const appName = useAppName();

  const { data, isLoading } = useGetPublicPropertiesQuery({ limit: 8 });
  const properties = Array.isArray(data) ? data : [];

  return (
    <LandingLayout>
      {/* Hero */}
      <section
        id="home"
        className="border-b bg-linear-to-b from-background-subtle to-background"
      >
        <div className="mx-auto grid max-w-page items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:py-24">
          <div className="flex enter-stagger flex-col gap-6">
            <h1 className="text-hero-mobile text-foreground lg:text-hero">
              Your Trusted Path to a{" "}
              <span className="text-accent-text-large">Verified Rental Home.</span>
            </h1>
            <p className="max-w-md text-muted-foreground">
              Fair, transparent, and fraud-free. {appName} ensures verified
              properties and landlords for your peace of mind.
            </p>
            {/* The column is too narrow for one row: location first, the rest below it. */}
            <PropertySearchBar className="max-w-xl sm:flex-wrap sm:*:first:basis-full sm:*:nth-2:flex-1 sm:*:nth-3:flex-1" />
          </div>

          <HeroVisual properties={properties} isLoading={isLoading} />
        </div>
      </section>

      {/* Featured Verified Properties */}
      <section id="listings" className="mx-auto w-full max-w-page px-4 py-16 sm:px-6">
        <div className="mb-8 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-h2">
              Featured Verified Properties
            </h2>
            <p className="mt-1 text-muted-foreground">
              Handpicked homes, inspected and ready for you.
            </p>
          </div>
          <Button variant="outline" nativeButton={false} render={<Link to="/listings" />}>
            View all
            <ArrowRight />
          </Button>
        </div>

        {isLoading ? (
          <div className="flex h-48 items-center justify-center">
            <Spinner />
          </div>
        ) : properties.length ? (
          // auto-fit, not auto-fill: auto-fill would keep an empty fourth column for three cards.
          <div className="grid enter-stagger grid-cols-[repeat(auto-fit,minmax(min(100%,16rem),1fr))] gap-6 *:w-full *:max-w-md">
            {properties.map((property) => (
              <PropertyCard key={property.id} property={property} />
            ))}
          </div>
        ) : (
          <div className="flex h-48 flex-col items-center justify-center gap-2 rounded-lg border text-center text-muted-foreground">
            <BrandLogo className="h-10! w-auto!" />
            <p>No verified properties available yet. Check back soon.</p>
          </div>
        )}
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="border-y bg-background-subtle">
        <div className="mx-auto max-w-page px-4 py-16 sm:px-6">
          <div className="mb-10 text-center">
            <h2 className="text-h2">How It Works</h2>
            <p className="mt-1 text-muted-foreground">
              A transparent process built to protect tenants and landlords.
            </p>
          </div>
          <div className="grid reveal-on-scroll gap-8 sm:grid-cols-3">
            {HOW_IT_WORKS.map((step, index) => (
              <div key={step.title} className="flex flex-col items-center text-center">
                <div className="relative mb-4 flex size-14 items-center justify-center rounded-xl bg-accent-subtle text-foreground">
                  <step.icon className="size-7" />
                  <span className="absolute -right-1 -top-1 flex size-6 items-center justify-center rounded-full bg-secondary text-xs font-semibold text-secondary-foreground ring-2 ring-background-subtle">
                    {index + 1}
                  </span>
                </div>
                <h3 className="text-h3">{step.title}</h3>
                <p className="mt-2 text-sm text-muted-foreground">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="mx-auto w-full max-w-3xl px-4 py-16 sm:px-6">
        <div className="mb-8 text-center">
          <h2 className="text-h2">
            Frequently Asked Questions
          </h2>
          <p className="mt-1 text-muted-foreground">
            Everything you need to know about renting with confidence.
          </p>
        </div>
        <Accordion className="reveal-on-scroll gap-3">
          {FAQS.map((faq, index) => (
            <AccordionItem key={faq.question} value={`faq-${index}`} className="surface-card">
              <AccordionTrigger className="min-h-12 items-center px-4 text-base font-semibold hover:text-accent-text hover:no-underline">{faq.question}</AccordionTrigger>
              <AccordionContent className="px-4 pb-4 text-base text-muted-foreground">{faq.answer}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </section>

      {/* CTA */}
      <section className="border-t bg-background-subtle">
        <div className="mx-auto max-w-page px-4 py-16 sm:px-6">
          <div className="mb-10 text-center">
            <h2 className="text-h2">
              Ready to Rent or List?
            </h2>
          </div>
          <div className="grid reveal-on-scroll gap-6 sm:grid-cols-2">
            <div className="flex flex-col items-start gap-3 surface-card p-6">
              <div className="flex size-11 items-center justify-center rounded-lg bg-accent-subtle text-foreground">
                <Users2 className="size-6" />
              </div>
              <h3 className="text-h3">Tenants</h3>
              <p className="text-sm text-muted-foreground">
                Find your verified home and join a fair rental queue.
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                <Button
                  size="lg"
                  nativeButton={false}
                  render={<Link to="/listings" />}
                >
                  Find Your Verified Home
                  <ArrowRight />
                </Button>
                {!isAuthenticated ? (
                  <Button
                    size="lg"
                    variant="ghost"
                    nativeButton={false}
                    render={<Link to="/auth/signup?role=tenant" />}
                  >
                    Sign up
                  </Button>
                ) : null}
              </div>
            </div>

            <div className="flex flex-col items-start gap-3 surface-card p-6">
              <div className="flex size-11 items-center justify-center rounded-lg bg-accent-subtle text-foreground">
                <ShieldCheck className="size-6" />
              </div>
              <h3 className="text-h3">Landlords</h3>
              <p className="text-sm text-muted-foreground">
                List your verified property and reach trusted tenants.
              </p>
              <Button
                size="lg"
                className="mt-2"
                variant="outline"
                nativeButton={false}
                render={
                  <Link to={isAuthenticated ? "/landlords" : "/auth/signup?role=landlord"} />
                }
              >
                List Your Verified Property
                <ArrowRight />
              </Button>
            </div>
          </div>
        </div>
      </section>
    </LandingLayout>
  );
}
