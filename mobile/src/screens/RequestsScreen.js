import { FlatList, RefreshControl, StyleSheet, Text } from "react-native";

import { useAuth } from "../auth";
import { Card, day, Loading, Message, Status } from "../components";
import { useLanguage } from "../i18n";
import { colors } from "../theme";
import { useData } from "../useData";

export default function RequestsScreen({ navigation }) {
  const { t } = useLanguage();
  const { user } = useAuth();
  const { data, error, loading, reload } = useData(user ? "/api/rental-requests" : null);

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

  return (
    <FlatList
      style={styles.screen}
      contentContainerStyle={styles.list}
      data={data}
      keyExtractor={(item) => String(item.id)}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={reload} />}
      ListEmptyComponent={<Message text={t("No rental requests yet.")} />}
      renderItem={({ item }) => (
        <Card>
          <Text style={styles.title}>{item.RequestProperty?.title}</Text>
          <Text style={styles.muted}>{item.RequestProperty?.city}</Text>
          <Status value={item.status} />
          <Text style={styles.muted}>
            {t("Queue #")}: {item.queue_position} · {day(item.createdAt)}
          </Text>
          {item.review_notes ? <Text style={styles.text}>{item.review_notes}</Text> : null}
        </Card>
      )}
    />
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  list: { padding: 12, gap: 12, flexGrow: 1 },
  title: { fontSize: 17, fontWeight: "700", color: colors.text },
  text: { fontSize: 15, color: colors.text },
  muted: { fontSize: 14, color: colors.muted },
});
