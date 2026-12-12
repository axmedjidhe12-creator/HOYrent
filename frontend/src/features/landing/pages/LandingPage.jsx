import { useSelector } from "react-redux";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  ShieldCheck,
  Search,
  ListChecks,
  KeyRound,
  Home,
  Building2,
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
        className="border-b bg-linear-to-b from-primary/5 to-background"
      >
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:py-24">
          <div className="flex flex-col gap-6">
            <h1 className="text-4xl font-extrabold tracking-tight text-foreground sm:text-5xl">
              Your Trusted Path to a{" "}
              <span className="text-primary">Verified Rental Home.</span>
            </h1>
            <p className="max-w-md text-lg text-muted-foreground">
              Fair, transparent, and fraud-free. {appName} ensures verified
              properties and landlords for your peace of mind.
            </p>
            <PropertySearchBar className="max-w-xl" />
          </div>

          <div className="relative hidden lg:block">
            <div className="aspect-4/3 w-full overflow-hidden rounded-2xl bg-primary/10">
              <div className="flex size-full items-center justify-center">
                <Home className="size-24 text-primary/40" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Verified Properties */}
      <section id="listings" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="mb-8 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">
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
      <section id="how-it-works" className="border-y bg-muted/30">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <div className="mb-10 text-center">
            <h2 className="text-2xl font-semibold tracking-tight">How It Works</h2>
            <p className="mt-1 text-muted-foreground">
              A transparent process built to protect tenants and landlords.
            </p>
          </div>
          <div className="grid gap-8 sm:grid-cols-3">
            {HOW_IT_WORKS.map((step, index) => (
              <div key={step.title} className="flex flex-col items-center text-center">
                <div className="relative mb-4 flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                  <step.icon className="size-7" />
                  <span className="absolute -right-1 -top-1 flex size-6 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
                    {index + 1}
                  </span>
                </div>
                <h3 className="font-semibold">{step.title}</h3>
                <p className="mt-2 text-sm text-muted-foreground">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <div className="mb-8 text-center">
          <h2 className="text-2xl font-semibold tracking-tight">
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
      <section className="border-t bg-primary/5">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <div className="mb-10 text-center">
            <h2 className="text-2xl font-semibold tracking-tight">
              Ready to Rent or List?
            </h2>
          </div>
          <div className="grid gap-6 sm:grid-cols-2">
            <div className="flex flex-col items-start gap-3 rounded-xl border bg-background p-6">
              <div className="flex size-11 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Users2 className="size-6" />
              </div>
              <h3 className="text-lg font-semibold">Tenants</h3>
              <p className="text-sm text-muted-foreground">
                Find your verified home and join a fair rental queue.
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                <Button
                  nativeButton={false}
                  render={<Link to="/listings" />}
                >
                  Find Your Verified Home
                  <ArrowRight />
                </Button>
                {!isAuthenticated ? (
                  <Button
                    variant="ghost"
                    nativeButton={false}
                    render={<Link to="/auth/signup?role=tenant" />}
                  >
                    Sign up
                  </Button>
                ) : null}
              </div>
            </div>

            <div className="flex flex-col items-start gap-3 rounded-xl border bg-background p-6">
              <div className="flex size-11 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <ShieldCheck className="size-6" />
              </div>
              <h3 className="text-lg font-semibold">Landlords</h3>
              <p className="text-sm text-muted-foreground">
                List your verified property and reach trusted tenants.
              </p>
              <Button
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
