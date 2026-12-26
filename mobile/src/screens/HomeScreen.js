// The home tab: the website's headline, search, and every listed home, the newest first.
import { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import {
  Bed,
  Building,
  Building2,
  House,
  LayoutGrid,
  Search,
  SlidersHorizontal,
  Trees,
} from "lucide-react-native";

import { useLanguage } from "../i18n";
import { openTab, Screen, TopBar } from "../layout";
import { PropertyGrid } from "../listings";
import { useTheme } from "../theme";
import { Empty, ErrorAlert, SearchBox, Spinner, Txt } from "../ui";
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

// The newest first; homes added in the same second keep the order they were added in, newest first.
const time = (property) => new Date(property.createdAt).getTime() || 0;
const newestFirst = (a, b) => time(b) - time(a) || b.id - a.id;

export default function HomeScreen({ navigation }) {
  const { c } = useTheme();
  const { t } = useLanguage();
  // Every listed home (the server gives at most 100).
  const { data, error, loading, reload } = useData("/api/public/properties?limit=100");
  const properties = useMemo(() => (Array.isArray(data) ? [...data].sort(newestFirst) : []), [data]);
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
        <View>
          <Txt variant="h3">{t("All Verified Properties")}</Txt>
          <Txt variant="xs" color={c.muted}>
            {t("Newest first")}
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
    </Screen>
  );
}

const styles = StyleSheet.create({
  intro: { padding: 16, paddingBottom: 12, gap: 10 },
  filter: { width: 34, height: 34, borderRadius: 9, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  categories: { paddingHorizontal: 16, gap: 12 },
  category: { alignItems: "center", gap: 4, minWidth: 52 },
  circle: { width: 46, height: 46, borderRadius: 23, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  section: { paddingHorizontal: 16, paddingVertical: 16, gap: 10 },
});
