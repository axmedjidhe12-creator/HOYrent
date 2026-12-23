// The home tab: the website's headline, search, featured homes, how it works and questions.
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import {
  Bed,
  Building,
  Building2,
  ChevronDown,
  ChevronUp,
  House,
  KeyRound,
  LayoutGrid,
  ListOrdered,
  Search,
  SlidersHorizontal,
  Trees,
} from "lucide-react-native";

import { useAuth } from "../auth";
import { useLanguage } from "../i18n";
import { openTab, Screen, TopBar } from "../layout";
import { isStaff } from "../manage/sections";
import { PropertyGrid } from "../listings";
import { useTheme } from "../theme";
import { Card, Empty, ErrorAlert, SearchBox, Spinner, Txt } from "../ui";
import { useData } from "../useData";

export const NO_FILTERS = {
  q: undefined,
  city: undefined,
  property_type: undefined,
  min_price: undefined,
  max_price: undefined,
};

const CATEGORIES = [
  ["All", LayoutGrid],
  ["House", House],
  ["Apartment", Building2],
  ["Villa", Trees],
  ["Studio", Building],
  ["Room", Bed],
];

// The tab each step opens.
const HOW_IT_WORKS = [
  [Search, "Search Verified Homes", "Listings"],
  [ListOrdered, "Join a Transparent Queue", "Queue"],
  [KeyRound, "Move In With Confidence", "Requests"],
];

const FAQS = [
  [
    "What does “verified” mean on HooyRent?",
    "Every landlord and property goes through an inspection and verification process before being listed. This protects tenants from fraud and guarantees the listing is genuine.",
  ],
  [
    "How does the rental queue work?",
    "When you apply for a property, you join a transparent, first-come queue. You can see your exact position and how many applicants are ahead of you. You may queue for up to five properties at a time.",
  ],
  [
    "Is it free for tenants?",
    "Yes. Browsing verified listings and joining queues is completely free for tenants. You only deal with verified landlords.",
  ],
  [
    "I'm a landlord. How do I list my property?",
    "Create an account, complete landlord verification, and submit your property for inspection. Once verified, your listing goes live to thousands of trusted tenants.",
  ],
];

function Question({ question, answer }) {
  const { c } = useTheme();
  const [open, setOpen] = useState(false);
  const Chevron = open ? ChevronUp : ChevronDown;
  return (
    <Card style={styles.question}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        aria-expanded={open}
        onPress={() => setOpen(!open)}
        style={styles.questionHead}
      >
        <Txt variant="sm" weight={600} style={styles.grow}>
          {question}
        </Txt>
        <Chevron size={16} color={c.muted} />
      </Pressable>
      {open ? (
        <Txt variant="sm" color={c.muted} style={styles.answer}>
          {answer}
        </Txt>
      ) : null}
    </Card>
  );
}

export default function HomeScreen({ navigation }) {
  const { c } = useTheme();
  const { t } = useLanguage();
  const { user } = useAuth();
  const { data, error, loading, reload } = useData("/api/public/properties?limit=4");
  const properties = Array.isArray(data) ? data : [];
  const [text, setText] = useState("");

  const browse = (filters) => openTab(navigation, "Listings", { ...NO_FILTERS, ...filters, at: Date.now() });

  return (
    <Screen header={<TopBar />} refreshing={loading && Boolean(data)} onRefresh={reload}>
      <View style={styles.intro}>
        <Txt variant="hero">
          {t("Your Trusted Path to a")}{" "}
          <Txt variant="hero" color={c.accentTextLarge}>
            {t("Verified Rental Home.")}
          </Txt>
        </Txt>
        <Txt variant="sm" color={c.muted}>
          {t("Fair, transparent, and fraud-free.")}
        </Txt>
        <SearchBox
          icon={Search}
          placeholder={t("Search city, district, or home...")}
          value={text}
          onChangeText={setText}
          onSubmitEditing={() => browse({ q: text.trim() || undefined })}
          right={
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t("Filters")}
              onPress={() => browse({ q: text.trim() || undefined })}
              style={[styles.filter, { backgroundColor: c.card, borderColor: c.border }]}
            >
              <SlidersHorizontal size={16} color={c.text} />
            </Pressable>
          }
        />
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categories}>
        {CATEGORIES.map(([name, Icon], index) => (
          <Pressable
            key={name}
            accessibilityRole="button"
            onPress={() => browse(index ? { property_type: name } : {})}
            style={styles.category}
          >
            <View
              style={[
                styles.circle,
                { backgroundColor: index ? c.subtle : c.accentSubtle, borderColor: index ? c.border : c.primary },
              ]}
            >
              <Icon size={19} color={index ? c.muted : c.text} />
            </View>
            <Txt variant="tiny" weight={index ? 500 : 700} color={index ? c.muted : c.text}>
              {t(name)}
            </Txt>
          </Pressable>
        ))}
      </ScrollView>

      <View style={styles.section}>
        <View style={styles.head}>
          <Txt variant="h3" style={styles.grow}>
            {t("Featured Verified Properties")}
          </Txt>
          <Txt variant="xs" weight={600} accessibilityRole="link" onPress={() => browse({})} style={styles.underline}>
            {t("See all")}
          </Txt>
        </View>
        {error ? (
          <ErrorAlert description={t(error)} action={t("Try again")} onPress={reload} />
        ) : !data ? (
          <Spinner />
        ) : properties.length ? (
          <PropertyGrid properties={properties} onOpen={(id) => navigation.navigate("Property", { id })} />
        ) : (
          <Empty>{t("No verified properties available yet. Check back soon.")}</Empty>
        )}
      </View>

      <View style={[styles.section, styles.band, { backgroundColor: c.subtle, borderColor: c.border }]}>
        <Txt variant="h3">{t("How It Works")}</Txt>
        <View style={styles.steps}>
          {HOW_IT_WORKS.map(([Icon, title, tab]) => (
            // Staff have no queue or requests of their own: all three steps lead to the homes.
            <Card
              key={title}
              style={styles.step}
              label={t(title)}
              onPress={() => openTab(navigation, isStaff(user) ? "Listings" : tab)}
            >
              <View style={[styles.stepIcon, { backgroundColor: c.accentSubtle }]}>
                <Icon size={16} color={c.text} />
              </View>
              <Txt variant="tiny" weight={600}>
                {t(title)}
              </Txt>
            </Card>
          ))}
        </View>
      </View>

      <View style={styles.section}>
        <Txt variant="h3">{t("FAQ")}</Txt>
        {FAQS.map(([question, answer]) => (
          <Question key={question} question={t(question)} answer={t(answer)} />
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  grow: { flex: 1 },
  intro: { padding: 16, paddingBottom: 12, gap: 10 },
  filter: { width: 34, height: 34, borderRadius: 9, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  categories: { paddingHorizontal: 16, gap: 12 },
  category: { alignItems: "center", gap: 4, minWidth: 52 },
  circle: { width: 46, height: 46, borderRadius: 23, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  section: { paddingHorizontal: 16, paddingVertical: 16, gap: 10 },
  head: { flexDirection: "row", alignItems: "center", gap: 10 },
  underline: { textDecorationLine: "underline" },
  band: { borderTopWidth: 1, borderBottomWidth: 1 },
  steps: { flexDirection: "row", gap: 8 },
  step: { flex: 1, padding: 10, gap: 6 },
  stepIcon: { width: 32, height: 32, borderRadius: 8, alignItems: "center", justifyContent: "center" },
  question: { padding: 0, gap: 0 },
  questionHead: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 48, paddingHorizontal: 14, paddingVertical: 10 },
  answer: { paddingHorizontal: 14, paddingBottom: 14 },
});
