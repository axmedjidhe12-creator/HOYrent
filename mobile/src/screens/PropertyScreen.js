import { useState } from "react";
import { Alert, Image, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";

import { request } from "../api";
import { useAuth } from "../auth";
import { Button, Card, Loading, Message, money, Status } from "../components";
import { photo } from "../config";
import { useLanguage } from "../i18n";
import { colors } from "../theme";
import { useData } from "../useData";

export default function PropertyScreen({ route, navigation }) {
  const { id } = route.params;
  const { t } = useLanguage();
  const { user } = useAuth();
  const { width } = useWindowDimensions();
  const [busy, setBusy] = useState(false);
  const { data: home, error, loading, reload } = useData(`/api/public/properties/${id}`);
  // The server answers with an error when the tenant is not in this queue.
  const position = useData(user ? `/api/queue/my-position/${id}` : null);

  if (error) return <Message text={t(error)} action={t("Try again")} onPress={reload} />;
  if (!home && loading) return <Loading />;
  if (!home) return null;

  const change = async (path) => {
    setBusy(true);
    try {
      const result = await request(path, { method: "POST", body: { _property_id: id } });
      if (result?.message) Alert.alert(t(result.message));
    } catch (e) {
      Alert.alert(t(e.message));
    } finally {
      setBusy(false);
      position.reload();
    }
  };

  const confirmLeave = () =>
    Alert.alert(t("Leave queue"), home.title, [
      { text: t("Cancel"), style: "cancel" },
      { text: t("Leave queue"), style: "destructive", onPress: () => change("/api/queue/leave") },
    ]);

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <ScrollView horizontal pagingEnabled>
        {(home.images ?? []).map((image) => (
          <Image key={image.filepath} source={photo(image.filepath)} style={[styles.photo, { width }]} />
        ))}
      </ScrollView>
      <View style={styles.body}>
        <Text style={styles.title}>{home.title}</Text>
        <Text style={styles.muted}>
          {[home.address, home.city, home.country].filter(Boolean).join(", ")}
        </Text>
        <Text style={styles.price}>
          {money(home.price, home.currency)} <Text style={styles.muted}>{t("/ month")}</Text>
        </Text>
        <Text style={styles.muted}>
          {t(`${home.bedrooms ?? 0} Bedrooms`)} · {t(`${home.bathrooms ?? 0} Bathrooms`)}
          {home.area_sqm ? ` · ${home.area_sqm} m²` : ""}
        </Text>

        {position.data ? (
          <Card>
            <Text style={styles.heading}>{t(`Your position: #${position.data.queue_position}`)}</Text>
            <Status value={position.data.status} />
            <Button title={t("Leave queue")} variant="danger" busy={busy} onPress={confirmLeave} />
          </Card>
        ) : user ? (
          <Button title={t("Join Queue")} busy={busy} onPress={() => change("/api/rental-requests")} />
        ) : (
          <Button title={t("Sign in to Join Queue")} onPress={() => navigation.navigate("Account")} />
        )}

        {home.description ? (
          <Card>
            <Text style={styles.heading}>{t("About this property")}</Text>
            <Text style={styles.text}>{home.description}</Text>
          </Card>
        ) : null}
        {home.amenities?.length ? (
          <Card>
            <Text style={styles.heading}>{t("Amenities")}</Text>
            <Text style={styles.text}>{home.amenities.join(" · ")}</Text>
          </Card>
        ) : null}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingBottom: 24 },
  photo: { height: 240, backgroundColor: colors.border },
  body: { padding: 16, gap: 10 },
  title: { fontSize: 22, fontWeight: "700", color: colors.text },
  price: { fontSize: 22, fontWeight: "700", color: colors.text },
  heading: { fontSize: 16, fontWeight: "700", color: colors.text },
  text: { fontSize: 15, lineHeight: 22, color: colors.text },
  muted: { fontSize: 14, fontWeight: "400", color: colors.muted },
});
