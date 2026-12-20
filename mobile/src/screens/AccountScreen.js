import { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { useAuth } from "../auth";
import { Button, Card, Field, Logo } from "../components";
import { LANGUAGES, useLanguage } from "../i18n";
import { colors } from "../theme";

function LanguageSwitch() {
  const { language, choose, t } = useLanguage();
  return (
    <View style={styles.languages}>
      <Text style={styles.label}>{t("Language")}</Text>
      <View style={styles.row}>
        {LANGUAGES.map(({ value, label }) => (
          <Pressable
            key={value}
            accessibilityRole="button"
            accessibilityState={{ selected: language === value }}
            onPress={() => choose(value)}
            style={[styles.language, language === value && styles.selected]}
          >
            <Text style={styles.label}>{label}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

function LoginForm() {
  const { t } = useLanguage();
  const { login } = useAuth();
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!name.trim() || !password) {
      setError("Both username/email and password are required.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await login(name.trim(), password);
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  };

  return (
    <Card>
      <View style={styles.brand}>
        <Logo size={56} />
        <Text style={styles.wordmark}>
          Hooy<Text style={styles.accent}>Rent</Text>
        </Text>
      </View>
      <Text style={styles.heading}>{t("Login to your account")}</Text>
      <Field
        label={t("Username or Email")}
        value={name}
        onChangeText={setName}
        autoCapitalize="none"
        autoCorrect={false}
        textContentType="username"
      />
      <Field
        label={t("Password")}
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        textContentType="password"
        onSubmitEditing={submit}
      />
      {error ? <Text style={styles.error}>{t(error)}</Text> : null}
      <Button title={t("Login")} busy={busy} onPress={submit} />
    </Card>
  );
}

function Profile() {
  const { t } = useLanguage();
  const { user, logout } = useAuth();
  const rows = [
    ["Name", [user.first_name, user.last_name].filter(Boolean).join(" ")],
    ["Username", user.username],
    ["Email", user.email],
    ["Phone number", user.phone],
    ["Role", t(user.role ?? "")],
  ];
  return (
    <>
      <Card>
        {rows.map(([label, value]) => (
          <View key={label}>
            <Text style={styles.muted}>{t(label)}</Text>
            <Text style={styles.value}>{value || "—"}</Text>
          </View>
        ))}
      </Card>
      <Button title={t("Log out")} variant="outline" onPress={logout} />
    </>
  );
}

export default function AccountScreen() {
  const { user } = useAuth();
  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {user ? <Profile /> : <LoginForm />}
        <LanguageSwitch />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: 16, gap: 16 },
  brand: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10 },
  wordmark: { fontSize: 28, fontWeight: "700", color: colors.navy },
  accent: { color: colors.orange },
  heading: { fontSize: 20, fontWeight: "700", color: colors.text, textAlign: "center" },
  error: { color: colors.danger, fontSize: 14 },
  muted: { fontSize: 13, color: colors.muted },
  value: { fontSize: 16, color: colors.text },
  languages: { gap: 8 },
  label: { color: colors.text, fontWeight: "600" },
  row: { flexDirection: "row", gap: 10 },
  language: {
    flex: 1,
    minHeight: 46,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  selected: { borderColor: colors.orange, borderWidth: 2 },
});
