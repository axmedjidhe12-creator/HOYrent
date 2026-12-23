// The browse tab: search, the filter icon and the homes that match.
import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Search } from "lucide-react-native";

import { PRICE_RANGES } from "../../../frontend/src/features/landing/utils/searchOptions";
import { FilterButton, FilterSheet } from "../filters";
import { useLanguage } from "../i18n";
import { Screen, TopBar } from "../layout";
import { PropertyGrid } from "../listings";
import { useTheme } from "../theme";
import { Empty, ErrorAlert, SearchBox, Spinner, Txt } from "../ui";
import { useData } from "../useData";
import { NO_FILTERS } from "./HomeScreen";

const FILTERS = Object.keys(NO_FILTERS);
const NO_CHOICES = { city: undefined, property_type: undefined, min_price: undefined, max_price: undefined };

export default function ListingsScreen({ navigation, route }) {
  const { c } = useTheme();
  const { t } = useLanguage();
  const params = route.params ?? {};
  const query = FILTERS.filter((name) => params[name])
    .map((name) => `${name}=${encodeURIComponent(params[name])}`)
    .join("&");
  const { data, error, loading, reload } = useData(`/api/public/properties${query ? `?${query}` : ""}`);
  const properties = Array.isArray(data) ? data : [];
  // The cities to choose from are those that have a home listed.
  const everything = useData("/api/public/properties?limit=100");
  const cities = [...new Set((Array.isArray(everything.data) ? everything.data : []).map((p) => p.city).filter(Boolean))];

  const [text, setText] = useState(params.q ?? "");
  const [filtering, setFiltering] = useState(false);
  const [seen, setSeen] = useState(params.at);
  // Another screen asked for a new search: show its words in the box.
  if (params.at !== seen) {
    setSeen(params.at);
    setText(params.q ?? "");
  }

  // Search a moment after the person stops typing.
  useEffect(() => {
    const words = text.trim() || undefined;
    if (words === params.q) return undefined;
    const timer = setTimeout(() => navigation.setParams({ q: words }), 450);
    return () => clearTimeout(timer);
  }, [text, params.q, navigation]);

  const price = PRICE_RANGES.find(
    (range) => range.min === (params.min_price ?? "") && range.max === (params.max_price ?? ""),
  )?.value;
  // How many of the three filters are on; the price counts once.
  const active = [params.city, params.property_type, params.min_price || params.max_price].filter(Boolean).length;

  return (
    <Screen header={<TopBar />} refreshing={loading && Boolean(data)} onRefresh={reload}>
      <View style={styles.page}>
        <View style={styles.head}>
          <Txt variant="h1">{t("Browse")}</Txt>
          {data ? (
            <Txt variant="xs" color={c.muted}>
              {properties.length} {t(properties.length === 1 ? "verified property" : "verified properties")}
            </Txt>
          ) : null}
        </View>
        <SearchBox
          icon={Search}
          placeholder={t("Search city, district, or title...")}
          value={text}
          onChangeText={setText}
          right={<FilterButton count={active} onPress={() => setFiltering(true)} />}
        />
      </View>

      <FilterSheet
        open={filtering}
        onClose={() => setFiltering(false)}
        cities={cities}
        city={params.city}
        price={price}
        type={params.property_type}
        total={data ? properties.length : null}
        onChange={(choice) => navigation.setParams(choice)}
        onClear={() => navigation.setParams(NO_CHOICES)}
      />

      <View style={styles.page}>
        {error ? (
          <ErrorAlert title={t("Failed to load listings")} description={t(error)} action={t("Try again")} onPress={reload} />
        ) : !data ? (
          <Spinner />
        ) : properties.length ? (
          <PropertyGrid properties={properties} showType onOpen={(id) => navigation.navigate("Property", { id })} />
        ) : (
          <Empty title={t("No properties found")}>
            {t(query ? "Try adjusting your search filters." : "Check back soon for new verified listings.")}
          </Empty>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  page: { padding: 16, gap: 10 },
  head: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 12 },
});
