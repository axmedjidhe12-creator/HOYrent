import { useSelector } from "react-redux";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Search,
  ListChecks,
  KeyRound,
  Building2,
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
import LandingLayout from "../components/LandingLayout";
import { PropertySearchBar } from "../components/PropertySearchBar";
import { PropertyCard } from "../components/PropertyCard";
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
    question: "What does “verified” mean on HOOYrent?",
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
      <section id="home" className="relative overflow-hidden bg-[#1E3A5F]">
        <svg
          className="pointer-events-none absolute -right-10 top-6 hidden opacity-10 lg:block"
          width="420"
          height="180"
          viewBox="0 0 320 140"
          fill="none"
          aria-hidden="true"
        >
          <path d="M20 120L160 18L300 120" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M235 72V34H260V90" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <svg
          className="pointer-events-none absolute -left-16 bottom-0 hidden opacity-[0.06] lg:block"
          width="300"
          height="130"
          viewBox="0 0 320 140"
          fill="none"
          aria-hidden="true"
        >
          <path d="M20 120L160 18L300 120" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>

        <div className="relative mx-auto flex max-w-7xl flex-col items-center gap-8 px-4 py-16 text-center sm:px-6 md:py-24">
          <div className="flex max-w-3xl flex-col items-center gap-4">
            <h1 className="font-heading text-4xl font-bold tracking-tight text-balance text-white sm:text-5xl">
              Find your <span className="text-[#F07C22]">verified</span> home
            </h1>
            <p className="max-w-2xl text-lg text-pretty text-white/85">
              Fair, transparent, and fraud-free. {appName} verifies every
              property and landlord, and your place in the rental queue is
              always visible.
            </p>
          </div>
          <PropertySearchBar className="w-full max-w-4xl text-left" />
        </div>
      </section>

      {/* Featured Verified Properties */}
      <section id="listings" className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="mb-8 flex items-end justify-between gap-4">
          <div>
            <h2 className="font-heading text-2xl font-bold tracking-tight sm:text-3xl">
              Featured verified properties
            </h2>
            <p className="mt-1 text-muted-foreground">
              Every listing is landlord-verified and inspected for accurate
              photos and pricing.
            </p>
          </div>
          <Button variant="link" nativeButton={false} render={<Link to="/listings" />}>
            Browse all properties
            <ArrowRight />
          </Button>
        </div>

        {isLoading ? (
          <div className="flex h-48 items-center justify-center">
            <Spinner />
          </div>
        ) : properties.length ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {properties.map((property) => (
              <PropertyCard key={property.id} property={property} />
            ))}
          </div>
        ) : (
          <div className="flex h-48 flex-col items-center justify-center gap-2 rounded-lg border text-center text-muted-foreground">
            <Building2 className="size-8" />
            <p>No verified properties available yet. Check back soon.</p>
          </div>
        )}
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="border-y bg-card">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
          <div className="mb-10 max-w-xl">
            <h2 className="font-heading text-2xl font-bold tracking-tight sm:text-3xl">
              How {appName} works
            </h2>
            <p className="mt-1 text-muted-foreground">
              A transparent, queue-based rental process built for fairness and
              peace of mind.
            </p>
          </div>
          <div className="grid gap-6 md:grid-cols-3">
            {HOW_IT_WORKS.map((step, index) => (
              <div
                key={step.title}
                className="flex flex-col gap-4 rounded-xl border bg-background p-6"
              >
                <div className="relative flex size-12 items-center justify-center rounded-lg border bg-card text-primary">
                  <step.icon className="size-6" />
                  <span className="absolute -right-2 -top-2 flex size-6 items-center justify-center rounded-full bg-brand text-xs font-bold text-brand-foreground">
                    {index + 1}
                  </span>
                </div>
                <div>
                  <h3 className="font-heading text-lg font-semibold">{step.title}</h3>
                  <p className="mt-1.5 text-sm text-pretty text-muted-foreground">
                    {step.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <div className="mb-8 text-center">
          <h2 className="font-heading text-2xl font-bold tracking-tight sm:text-3xl">
            Frequently Asked Questions
          </h2>
          <p className="mt-1 text-muted-foreground">
            Everything you need to know about renting with confidence.
          </p>
        </div>
        <Accordion>
          {FAQS.map((faq, index) => (
            <AccordionItem key={faq.question} value={`faq-${index}`}>
              <AccordionTrigger>{faq.question}</AccordionTrigger>
              <AccordionContent>{faq.answer}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </section>

      {/* CTA */}
      <section className="mx-auto w-full max-w-7xl px-4 pb-16 sm:px-6">
        <div className="relative overflow-hidden rounded-2xl bg-[#1E3A5F] p-8 md:p-12">
          <svg
            className="pointer-events-none absolute -right-6 -top-4 hidden opacity-10 md:block"
            width="260"
            height="120"
            viewBox="0 0 320 140"
            fill="none"
            aria-hidden="true"
          >
            <path d="M20 120L160 18L300 120" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M235 72V34H260V90" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <div className="relative grid gap-10 md:grid-cols-2">
            <div className="flex flex-col items-start gap-3">
              <h2 className="font-heading text-2xl font-bold text-white sm:text-3xl">
                Own a property?
              </h2>
              <p className="max-w-md text-white/85">
                Get your landlord badge verified, manage incoming rental
                queues, and fill vacancies faster with trusted tenants.
              </p>
              <Button
                variant="brand"
                size="lg"
                className="mt-2 h-11 px-5"
                nativeButton={false}
                render={
                  <Link to={isAuthenticated ? "/landlords" : "/auth/signup?role=landlord"} />
                }
              >
                <Building2 />
                List your verified property
              </Button>
            </div>

            <div className="flex flex-col items-start gap-3 md:border-l md:border-white/15 md:pl-10">
              <h2 className="font-heading text-2xl font-bold text-white sm:text-3xl">
                Looking for a home?
              </h2>
              <p className="max-w-md text-white/85">
                Browse verified listings for free and join a fair, transparent
                rental queue.
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                <Button
                  size="lg"
                  className="h-11 bg-white px-5 text-[#1E3A5F] hover:bg-white/90"
                  nativeButton={false}
                  render={<Link to="/listings" />}
                >
                  Find your verified home
                  <ArrowRight />
                </Button>
                {!isAuthenticated ? (
                  <Button
                    variant="ghost"
                    size="lg"
                    className="h-11 px-5 text-white hover:bg-white/10 hover:text-white"
                    nativeButton={false}
                    render={<Link to="/auth/signup?role=tenant" />}
                  >
                    Sign up
                  </Button>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      </section>
    </LandingLayout>
  );
}
