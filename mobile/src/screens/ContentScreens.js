// About, Contact, Privacy and Terms, with the website's wording.
import { Linking, StyleSheet, View } from "react-native";
import { ListChecks, Mail, MapPin, Phone, ShieldCheck, UsersRound } from "lucide-react-native";

import { useFeedback } from "../feedback";
import { useLanguage } from "../i18n";
import { BackBar, Screen } from "../layout";
import { useTheme } from "../theme";
import { Badge, Button, Card, Txt } from "../ui";

function Page({ title, subtitle, children }) {
  const { c } = useTheme();
  return (
    <Screen header={<BackBar title={title} />} inset>
      <View style={styles.body}>
        <Txt variant="sm" color={c.muted}>
          {subtitle}
        </Txt>
        {children}
      </View>
    </Screen>
  );
}

function Para({ children }) {
  const { c } = useTheme();
  return (
    <Txt color={c.muted} style={styles.para}>
      {children}
    </Txt>
  );
}

/** A card; with `onPress` the whole card is a button, named by `action` at its corner. */
function Tile({ icon: Icon, title, onPress, action, children }) {
  const { c } = useTheme();
  return (
    <Card onPress={onPress} label={title}>
      <View style={styles.tileTop}>
        <View style={[styles.icon, { backgroundColor: c.accentSubtle }]}>
          <Icon size={20} color={c.accentText} />
        </View>
        {onPress ? <Badge tone="accent" label={action} /> : null}
      </View>
      <Txt variant="h3">{title}</Txt>
      {children}
    </Card>
  );
}

const VALUES = [
  [ShieldCheck, "Verification First", "Every landlord and property is inspected and verified before it reaches a tenant."],
  [ListChecks, "Radical Transparency", "Our first-come rental queue shows your exact position—no hidden lists or favoritism."],
  [UsersRound, "Built for Trust", "We connect genuine tenants with genuine landlords, removing fraud from the rental journey."],
];

export function AboutScreen() {
  const { c } = useTheme();
  const { t } = useLanguage();
  return (
    <Page title={t("About HooyRent")} subtitle={t("Your trusted path to a verified rental home.")}>
      <Para>
        {t(
          "HooyRent was built to solve a simple but painful problem: renting a home should not be a gamble. Too many tenants lose money and time to fraudulent listings and unfair processes. We set out to change that by making verification and transparency the foundation of every rental.",
        )}
      </Para>
      <Para>
        {t(
          "We verify landlords and inspect properties before they are listed, then give every applicant a fair, visible place in line through our transparent rental queue. The result is a rental experience built on trust—for tenants and landlords alike.",
        )}
      </Para>
      {VALUES.map(([icon, title, text]) => (
        <Tile key={title} icon={icon} title={t(title)}>
          <Txt variant="sm" color={c.muted}>
            {t(text)}
          </Txt>
        </Tile>
      ))}
    </Page>
  );
}

const CONTACTS = [
  [Mail, "Email", "support@hooyrent.com", "mailto:support@hooyrent.com", "Send email"],
  [Phone, "Phone", "+251 900 000 000", "tel:+251900000000", "Call"],
  [MapPin, "Office", "Addis Ababa, Ethiopia", "https://www.google.com/maps/search/?api=1&query=Addis+Ababa%2C+Ethiopia", "Open map"],
];

export function ContactScreen() {
  const { c } = useTheme();
  const { t } = useLanguage();
  const { toast } = useFeedback();
  // The phone opens its own dialler, mail app or map; with no app for it, the person is told.
  const open = (href) => () =>
    Linking.openURL(href).catch(() => toast(t("This phone has no app to open that."), { type: "error" }));
  return (
    <Page title={t("Contact Us")} subtitle={t("Have a question? The HooyRent team is here to help.")}>
      {CONTACTS.map(([icon, label, value, href, action]) => (
        <Tile key={label} icon={icon} title={t(label)} onPress={open(href)} action={t(action)}>
          <Txt variant="sm" color={c.accentText}>
            {value}
          </Txt>
        </Tile>
      ))}
      <Para>
        {t(
          "Our support team typically responds within one business day. For landlord verification or property inspection requests, please sign in to your account and use the dashboard.",
        )}
      </Para>
    </Page>
  );
}

function Sections({ title, subtitle, intro, sections, children }) {
  const { t } = useLanguage();
  return (
    <Page title={t(title)} subtitle={t(subtitle)}>
      <Para>{intro}</Para>
      {sections.map(([heading, text]) => (
        <View key={heading} style={styles.section}>
          <Txt variant="h2">{t(heading)}</Txt>
          <Para>{Array.isArray(text) ? `${t(text[0])} HooyRent ${t(text[1])}` : t(text)}</Para>
        </View>
      ))}
      {children}
    </Page>
  );
}

export function PrivacyScreen({ navigation }) {
  const { t } = useLanguage();
  return (
  <Sections
    title="Privacy Policy"
    subtitle="How we collect, use, and protect your information."
    intro={`${t("This Privacy Policy explains how")} HooyRent ${t(
      "handles the personal information you provide when using our platform. By using",
    )} HooyRent${t(", you agree to the practices described here.")}`}
    sections={[
      [
        "Information We Collect",
        "We collect the information you provide when creating an account, submitting a rental request, or listing a property—such as your name, contact details, and property information. We also collect basic usage data to improve the service.",
      ],
      [
        "How We Use Your Information",
        "Your information is used to verify landlords and properties, manage rental queues, connect tenants with verified landlords, and keep the platform secure and fraud-free.",
      ],
      [
        "Data Protection",
        "We apply reasonable technical and organizational measures to protect your data. We never sell your personal information to third parties.",
      ],
      [
        "Your Rights",
        "You may request access to, correction of, or deletion of your personal data at any time by contacting our support team.",
      ],
    ]}
  >
    <Button title={t("Terms of Service")} variant="outline" onPress={() => navigation.navigate("Terms")} />
  </Sections>
  );
}

export function TermsScreen() {
  const { t } = useLanguage();
  return (
  <Sections
    title="Terms of Service"
    subtitle="The rules for using our platform."
    intro={`${t("These Terms of Service govern your use of")} HooyRent${t(
      ". By accessing or using the platform, you agree to be bound by these terms.",
    )}`}
    sections={[
      [
        "Using the Platform",
        [
          "You must provide accurate information and use",
          "only for lawful rental activities. Tenants may join queues for available verified properties; landlords must complete verification before listing.",
        ],
      ],
      [
        "Verification",
        "HooyRent verifies landlords and inspects properties to reduce fraud. Verification does not constitute a guarantee, and you remain responsible for your own rental decisions and agreements.",
      ],
      [
        "Rental Queue",
        "Rental queues operate on a first-come basis. Your position is visible and may change if applicants ahead of you withdraw. Queue entries may expire according to platform rules.",
      ],
      [
        "Account Responsibility",
        "You are responsible for maintaining the confidentiality of your account credentials and for all activity under your account.",
      ],
      [
        "Changes to These Terms",
        "We may update these terms from time to time. Continued use of the platform after changes take effect constitutes acceptance of the revised terms.",
      ],
    ]}
  />
  );
}

const styles = StyleSheet.create({
  body: { padding: 16, gap: 20 },
  para: { lineHeight: 24 },
  section: { gap: 4 },
  icon: { width: 40, height: 40, borderRadius: 8, alignItems: "center", justifyContent: "center" },
  tileTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
});
