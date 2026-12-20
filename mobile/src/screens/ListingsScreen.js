import { useState } from "react";
import { FlatList, Image, RefreshControl, StyleSheet, Text, TextInput, View } from "react-native";

import { Card, Loading, Message, money } from "../components";
import { photo } from "../config";
import { useLanguage } from "../i18n";
import { colors } from "../theme";
import { useData } from "../useData";

export default function ListingsScreen({ navigation }) {
  const { t } = useLanguage();
  const [text, setText] = useState("");
  const [query, setQuery] = useState("");
  const { data, error, loading, reload } = useData(
    `/api/public/properties${query ? `?q=${encodeURIComponent(query)}` : ""}`,
  );

  return (
    <View style={styles.screen}>
      <TextInput
        accessibilityLabel={t("City or area")}
        placeholder={t("City or area")}
        placeholderTextColor={colors.muted}
        returnKeyType="search"
        value={text}
        onChangeText={setText}
        onSubmitEditing={() => setQuery(text.trim())}
        style={styles.search}
      />
      {error ? <Message text={t(error)} action={t("Try again")} onPress={reload} /> : null}
      {!data && loading ? <Loading /> : null}
      {data ? (
        <FlatList
          data={data}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={loading} onRefresh={reload} />}
          ListEmptyComponent={<Message text={t("No results.")} />}
          renderItem={({ item }) => (
            <Card
              style={styles.card}
              onPress={() => navigation.navigate("Property", { id: item.id })}
            >
              {item.images?.[0]?.filepath ? (
                <Image source={photo(item.images[0].filepath)} style={styles.photo} />
              ) : null}
              <View style={styles.body}>
                <Text style={styles.title}>{item.title}</Text>
                <Text style={styles.muted}>{[item.city, item.country].filter(Boolean).join(", ")}</Text>
                <Text style={styles.price}>
                  {money(item.price, item.currency)} <Text style={styles.muted}>{t("/ month")}</Text>
                </Text>
                <Text style={styles.muted}>
                  {t(`${item.bedrooms ?? 0} Bedrooms`)} · {t(`${item.bathrooms ?? 0} Bathrooms`)}
                </Text>
              </View>
            </Card>
          )}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  search: {
    margin: 12,
    marginBottom: 0,
    minHeight: 46,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    backgroundColor: colors.card,
    color: colors.text,
    fontSize: 16,
  },
  list: { padding: 12, gap: 12 },
  card: { padding: 0, overflow: "hidden" },
  photo: { width: "100%", height: 180, backgroundColor: colors.border },
  body: { padding: 14, gap: 4 },
  title: { fontSize: 17, fontWeight: "700", color: colors.text },
  price: { fontSize: 18, fontWeight: "700", color: colors.text },
  muted: { fontSize: 14, fontWeight: "400", color: colors.muted },
});
