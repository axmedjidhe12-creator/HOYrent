import { MailIcon, PhoneIcon, MapPinIcon } from "lucide-react";
import { useAppName } from "@/hooks/useBranding";
import ContentPage from "../components/ContentPage";

const CONTACTS = [
  {
    icon: MailIcon,
    label: "Email",
    value: "support@hoyrent.com",
    href: "mailto:support@hoyrent.com",
  },
  {
    icon: PhoneIcon,
    label: "Phone",
    value: "+251 900 000 000",
    href: "tel:+251900000000",
  },
  {
    icon: MapPinIcon,
    label: "Office",
    value: "Addis Ababa, Ethiopia",
  },
];

export default function ContactPage() {
  const appName = useAppName();

  return (
    <ContentPage
      eyebrow="Get in touch"
      title="Contact Us"
      subtitle={`Have a question? The ${appName} team is here to help.`}
    >
      <div className="grid gap-4 sm:grid-cols-3">
        {CONTACTS.map((contact) => (
          <div key={contact.label} className="rounded-xl border bg-card p-5 transition-all hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md">
            <div className="mb-3 flex size-10 items-center justify-center rounded-lg bg-primary text-white [&_svg]:text-brand">
              <contact.icon className="size-5" />
            </div>
            <h2 className="text-base">{contact.label}</h2>
            {contact.href ? (
              <a
                href={contact.href}
                className="mt-1 block text-sm text-primary hover:underline"
              >
                {contact.value}
              </a>
            ) : (
              <p className="mt-1 text-sm">{contact.value}</p>
            )}
          </div>
        ))}
      </div>

      <p>
        Our support team typically responds within one business day. For
        landlord verification or property inspection requests, please sign in to
        your account and use the dashboard.
      </p>
    </ContentPage>
  );
}
