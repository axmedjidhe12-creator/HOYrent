import { Alert, FlatList, RefreshControl, StyleSheet, Text, View } from "react-native";

import { request } from "../api";
import { useAuth } from "../auth";
import { Button, Card, day, Loading, Message, money, Status } from "../components";
import { useLanguage } from "../i18n";
import { colors } from "../theme";
import { useData } from "../useData";

export default function QueueScreen({ navigation }) {
  const { t } = useLanguage();
  const { user } = useAuth();
  const { data, error, loading, reload } = useData(user ? "/api/queue/my" : null);

  if (!user) {
    return (
      <Message
        text={t("Log in to see your queue and requests.")}
        action={t("Log in")}
        onPress={() => navigation.navigate("Account")}
      />
    );
  }
  if (error) return <Message text={t(error)} action={t("Try again")} onPress={reload} />;
  if (!data) return <Loading />;

  const leave = async (id) => {
    try {
      await request("/api/queue/leave", { method: "POST", body: { id } });
    } catch (e) {
      Alert.alert(t(e.message));
    }
    reload();
  };

  const confirmLeave = (item) =>
    Alert.alert(t("Leave queue"), item.RequestProperty?.title, [
      { text: t("Cancel"), style: "cancel" },
      { text: t("Leave queue"), style: "destructive", onPress: () => leave(item.id) },
    ]);

  return (
    <FlatList
      style={styles.screen}
      contentContainerStyle={styles.list}
      data={data.queue}
      keyExtractor={(item) => String(item.id)}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={reload} />}
      ListHeaderComponent={<Text style={styles.muted}>{t(`${data.total} of ${data.max} slots used`)}</Text>}
      ListEmptyComponent={<Message text={t("You are not in any property queues yet.")} />}
      renderItem={({ item }) => (
        <Card>
          <Text style={styles.title}>{item.RequestProperty?.title}</Text>
          <Text style={styles.muted}>
            {item.RequestProperty?.city} ·{" "}
            {money(item.RequestProperty?.price, item.RequestProperty?.currency)}
          </Text>
          <View style={styles.row}>
            <Text style={styles.position}>#{item.queue_position}</Text>
            <Status value={item.status} />
          </View>
          <Text style={styles.muted}>
            {t("Expires")}: {day(item.expires_at)}
          </Text>
          {["pending", "under_review"].includes(item.status) ? (
            <Button title={t("Leave queue")} variant="outline" onPress={() => confirmLeave(item)} />
          ) : null}
        </Card>
      )}
    />
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  list: { padding: 12, gap: 12, flexGrow: 1 },
  row: { flexDirection: "row", alignItems: "center", gap: 12 },
  title: { fontSize: 17, fontWeight: "700", color: colors.text },
  position: { fontSize: 22, fontWeight: "700", color: colors.text },
  muted: { fontSize: 14, color: colors.muted },
});
