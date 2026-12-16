import { MailIcon, PhoneIcon, MapPinIcon } from "lucide-react";
import { useAppName } from "@/hooks/useBranding";
import ContentPage from "../components/ContentPage";

const CONTACTS = [
  {
    icon: MailIcon,
    label: "Email",
    value: "support@hooyrent.com",
    href: "mailto:support@hooyrent.com",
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
      title="Contact Us"
      subtitle={`Have a question? The ${appName} team is here to help.`}
    >
      <div className="grid gap-4 sm:grid-cols-3">
        {CONTACTS.map((contact) => (
          <div key={contact.label} className="surface-card p-4">
            <div className="mb-3 flex size-10 items-center justify-center rounded-lg bg-accent-subtle text-accent-text">
              <contact.icon className="size-5" />
            </div>
            <h2 className="text-h3!">{contact.label}</h2>
            {contact.href ? (
              <a
                href={contact.href}
                className="mt-1 block text-sm text-accent-text hover:underline"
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
