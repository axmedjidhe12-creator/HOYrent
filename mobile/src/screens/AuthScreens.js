// Login, sign-up and forgot password: a heading, then the form on a sheet.
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ArrowLeft, AtSign, Check, Globe, House, Info, KeyRound, Lock, Mail, Send, ShieldCheck, UserRound } from "lucide-react-native";

import { COUNTRIES, DEFAULT_DIAL_CODE, getCountryFlag } from "../../../frontend/src/data/countries";
import { request } from "../api";
import { useAuth } from "../auth";
import { useFeedback } from "../feedback";
import { useLanguage } from "../i18n";
import { Brand, goBack, LanguageMenu, openTab, Screen } from "../layout";
import { isStaff } from "../manage/sections";
import { useTheme } from "../theme";
import { ArrowButton, Card, Checkbox, ErrorAlert, Field, Select, Txt } from "../ui";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** The top of the page on one colour and the form on a rounded sheet of the other. */
function AuthPage({ bar, heading, sheetOnTop = false, foot, children }) {
  const { c, dark } = useTheme();
  const insets = useSafeAreaInsets();
  // In the dark theme the sheet is always the lighter of the two colours.
  const swap = sheetOnTop && !dark;
  const top = swap ? c.subtle : c.background;
  const sheet = swap ? c.background : c.subtle;
  return (
    <Screen background={sheet}>
      <View style={[styles.top, { backgroundColor: top, paddingTop: insets.top + 12 }]}>
        <View style={styles.bar}>{bar}</View>
        {heading}
      </View>
      <View style={{ backgroundColor: top }}>
        <View style={[styles.sheetTop, { backgroundColor: sheet, borderColor: c.border }]}>
          <View style={[styles.handle, { backgroundColor: c.border }]} />
        </View>
      </View>
      <View style={styles.sheet}>{children}</View>
      {foot ? <View style={[styles.foot, { paddingBottom: 16 + insets.bottom }]}>{foot}</View> : null}
    </Screen>
  );
}

function Pill({ children, onPress, label }) {
  const { c } = useTheme();
  const look = [styles.pill, { backgroundColor: c.card, borderColor: c.border }];
  if (!onPress) return <View style={look}>{children}</View>;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={look}>
      {children}
    </Pressable>
  );
}

function BackPill({ title, onPress }) {
  const { c } = useTheme();
  return (
    <Pill label={title} onPress={onPress}>
      <ArrowLeft size={15} color={c.text} />
      <Txt variant="xs" weight={600}>
        {title}
      </Txt>
    </Pill>
  );
}

function Link({ children, onPress, variant = "xs" }) {
  const { c } = useTheme();
  return (
    <Txt
      variant={variant}
      weight={600}
      color={c.accentText}
      accessibilityRole="link"
      onPress={onPress}
      style={styles.underline}
    >
      {children}
    </Txt>
  );
}

function Title({ children, mark = "." }) {
  const { c } = useTheme();
  return (
    <Txt variant="hero">
      {children}
      <Txt variant="hero" color={c.primary}>
        {mark}
      </Txt>
    </Txt>
  );
}

/** A little drawing of a rental card, beside "Welcome back". */
function Picture() {
  const { c } = useTheme();
  return (
    <View style={[styles.picture, { backgroundColor: c.card, borderColor: c.border }]}>
      <View style={[styles.pictureIcon, { backgroundColor: c.primary }]}>
        <House size={17} color={c.onPrimary} />
      </View>
      <View style={[styles.stroke, { backgroundColor: c.border }]} />
      <View style={[styles.stroke, styles.shortStroke, { backgroundColor: c.border }]} />
      <View style={styles.pictureFoot}>
        <View style={[styles.pictureTag, { backgroundColor: c.accentSubtle }]} />
        <View style={[styles.tick, { backgroundColor: c.primary }]}>
          <Check size={12} strokeWidth={3} color={c.onPrimary} />
        </View>
      </View>
    </View>
  );
}

/** What the fields are filled with, so that they stand out from their sheet. */
function useFill(onWhite = false) {
  const { c, dark } = useTheme();
  if (dark) return c.background;
  return onWhite ? c.subtle : c.card;
}

/** After signing in: back to the home the person was reading, or to their dashboard. */
const enter = (navigation, back, user) => {
  if (back && navigation.canGoBack()) return navigation.goBack();
  return isStaff(user) ? openTab(navigation, "Manage") : navigation.replace("Dashboard");
};

export function LoginScreen({ navigation, route }) {
  const { c } = useTheme();
  const { t } = useLanguage();
  const { login } = useAuth();
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const back = route.params?.back;
  const fill = useFill(true);

  const submit = async () => {
    if (!name.trim() || !password) {
      setError("Both username/email and password are required.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const user = await login(name.trim(), password, remember);
      enter(navigation, back, user);
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  };

  return (
    <AuthPage
      sheetOnTop
      bar={
        <>
          <Pressable accessibilityRole="button" accessibilityLabel={t("Back")} onPress={() => goBack(navigation)}>
            <Brand boxed />
          </Pressable>
          <Pill>
            <View style={[styles.dot, { backgroundColor: c.primary }]} />
            <Txt variant="xs" weight={600}>
              {t("Secure login")}
            </Txt>
          </Pill>
        </>
      }
      heading={
        <View style={styles.welcome}>
          <View style={styles.grow}>
            <Title>{t("Welcome back")}</Title>
            <Txt variant="sm" color={c.muted}>
              {t("Log in to manage your queue slots and rental requests.")}
            </Txt>
          </View>
          <Picture />
        </View>
      }
      foot={
        <Txt variant="xs" color={c.muted} center>
          {t("Don't have an account?")}{" "}
          <Link onPress={() => navigation.replace("Signup", { back })}>{t("Sign up")}</Link>
        </Txt>
      }
    >
      <Field
        label={t("Username or Email")}
        icon={UserRound}
        fill={fill}
        value={name}
        onChangeText={setName}
        autoCapitalize="none"
        autoCorrect={false}
        textContentType="username"
      />
      <Field
        label={t("Password")}
        icon={Lock}
        fill={fill}
        secure
        value={password}
        onChangeText={setPassword}
        textContentType="password"
        onSubmitEditing={submit}
      />
      <View style={styles.spread}>
        <Checkbox checked={remember} onChange={setRemember} label={t("Remember me")}>
          <Txt variant="xs" weight={500}>
            {t("Remember me")}
          </Txt>
        </Checkbox>
        <Link onPress={() => navigation.navigate("ForgotPassword")}>{t("Forgot password?")}</Link>
      </View>
      {route.params?.expired && !error ? (
        <Card>
          <Txt variant="sm" color={c.info}>
            {t("Your session has ended. Please log in again.")}
          </Txt>
        </Card>
      ) : null}
      {error ? <ErrorAlert description={t(error)} /> : null}
      <ArrowButton title={t("Login")} busy={busy} onPress={submit} />
    </AuthPage>
  );
}

const ROLES = [
  ["tenant", House, "I'm a Tenant", "Find a home"],
  ["landlord", KeyRound, "I'm a Landlord", "List your property"],
];

const EMPTY = {
  first_name: "",
  last_name: "",
  username: "",
  email: "",
  phone: "",
  password: "",
  confirmPassword: "",
};

const REQUIRED = ["first_name", "last_name", "username", "email", "password", "confirmPassword"];

export function SignupScreen({ navigation, route }) {
  const { c } = useTheme();
  const { t } = useLanguage();
  const { register } = useAuth();
  const { toast } = useFeedback();
  const [role, setRole] = useState(route.params?.role === "landlord" ? "landlord" : "tenant");
  const [form, setForm] = useState(EMPTY);
  const [dialCode, setDialCode] = useState(DEFAULT_DIAL_CODE);
  const [agreed, setAgreed] = useState(false);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [languages, setLanguages] = useState(false);
  const back = route.params?.back;
  const fill = useFill();

  const field = (name, label, props) => (
    <Field
      label={t(label)}
      fill={fill}
      value={form[name]}
      error={errors[name] ? t(errors[name]) : undefined}
      onChangeText={(value) => {
        setForm((current) => ({ ...current, [name]: value }));
        setErrors((current) => ({ ...current, [name]: undefined }));
      }}
      {...props}
    />
  );

  const submit = async () => {
    setError("");
    const found = {};
    for (const name of REQUIRED) {
      if (!form[name].trim()) found[name] = "This field is required.";
    }
    if (!found.email && !EMAIL.test(form.email.trim())) found.email = "Enter a valid email address.";
    if (!found.password && form.password.length < 8) found.password = "Password must be at least 8 characters.";
    else if (!found.confirmPassword && form.password !== form.confirmPassword) {
      found.confirmPassword = "Passwords do not match.";
    }
    if (!agreed) found.agreed = "Accept the terms to continue.";
    setErrors(found);
    if (Object.keys(found).length) return;

    const digits = form.phone.replace(/\D/g, "");
    const { confirmPassword, ...rest } = form;
    setBusy(true);
    try {
      const user = await register({ ...rest, phone: digits ? `${dialCode}${digits}` : "", role });
      toast(t("Account created!"), { type: "success", description: t(`Welcome to HooyRent, ${user.first_name}.`) });
      enter(navigation, back, user);
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  };

  return (
    <AuthPage
      bar={
        <>
          <BackPill title={t("Log in")} onPress={() => navigation.replace("Login", { back })} />
          <Brand boxed />
          <Pill label={t("Change language")} onPress={() => setLanguages(true)}>
            <Globe size={17} color={c.text} />
          </Pill>
          <LanguageMenu open={languages} onClose={() => setLanguages(false)} />
        </>
      }
      heading={
        <View style={styles.heading}>
          <Title>{t("Create account")}</Title>
          <Txt variant="sm" color={c.muted}>
            {t("Choose your role to get started with HooyRent.")}
          </Txt>
        </View>
      }
    >
      <View style={styles.roles}>
        {ROLES.map(([value, Icon, label, description]) => {
          const active = role === value;
          return (
            <Pressable
              key={value}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              aria-selected={active}
              onPress={() => setRole(value)}
              style={[styles.role, { backgroundColor: c.card, borderColor: active ? c.primary : c.border }]}
            >
              <View style={[styles.roleIcon, { backgroundColor: active ? c.primary : c.subtle }]}>
                <Icon size={18} color={active ? c.onPrimary : c.muted} />
              </View>
              <View style={styles.grow}>
                <Txt variant="tiny" weight={700}>
                  {t(label)}
                </Txt>
                <Txt variant="tiny" color={active ? c.accentText : c.muted}>
                  {t(description)}
                </Txt>
              </View>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.pair}>
        <View style={styles.grow}>{field("first_name", "First name", { textContentType: "givenName" })}</View>
        <View style={styles.grow}>{field("last_name", "Last name", { textContentType: "familyName" })}</View>
      </View>
      {field("username", "Username", { icon: AtSign, autoCapitalize: "none", autoCorrect: false })}
      {field("email", "Email", {
        icon: Mail,
        keyboardType: "email-address",
        autoCapitalize: "none",
        autoCorrect: false,
      })}

      <View style={styles.pair}>
        <Select
          label={t("Country code")}
          fill={fill}
          value={dialCode}
          onChange={setDialCode}
          shown={`${getCountryFlag(COUNTRIES.find((country) => country.dialCode === dialCode)?.code)} ${dialCode}`}
          options={COUNTRIES.map((country) => ({
            key: country.code,
            value: country.dialCode,
            label: `${getCountryFlag(country.code)} ${t(country.name)} ${country.dialCode}`,
          }))}
          style={styles.dial}
        />
        <View style={styles.grow}>{field("phone", "Phone number", { keyboardType: "phone-pad" })}</View>
      </View>

      {field("password", "Password", {
        icon: Lock,
        secure: true,
        placeholder: t("Create password"),
        textContentType: "newPassword",
      })}
      {field("confirmPassword", "Confirm password", {
        icon: ShieldCheck,
        secure: true,
        placeholder: t("Repeat password"),
        textContentType: "newPassword",
      })}

      <Checkbox
        checked={agreed}
        label={t("I agree to HooyRent's Terms and Privacy Policy")}
        onChange={(value) => {
          setAgreed(value);
          setErrors((current) => ({ ...current, agreed: undefined }));
        }}
      >
        <Txt variant="xs" style={styles.grow}>
          {t("I agree to HooyRent's")} <Link onPress={() => navigation.navigate("Terms")}>{t("Terms")}</Link> {t("and")}{" "}
          <Link onPress={() => navigation.navigate("Privacy")}>{t("Privacy Policy")}</Link>
        </Txt>
      </Checkbox>
      {errors.agreed ? (
        <Txt variant="xs" color={c.danger}>
          {t(errors.agreed)}
        </Txt>
      ) : null}
      {error ? <ErrorAlert title={t("Registration failed")} description={t(error)} /> : null}
      <ArrowButton title={t("Sign up")} busy={busy} onPress={submit} />
      <Txt variant="xs" color={c.muted} center>
        {t("Already have an account?")}{" "}
        <Link onPress={() => navigation.replace("Login", { back })}>{t("Log in")}</Link>
      </Txt>
    </AuthPage>
  );
}

export function ForgotPasswordScreen({ navigation }) {
  const { c } = useTheme();
  const { t } = useLanguage();
  const [email, setEmail] = useState("");
  const [fieldError, setFieldError] = useState("");
  const [error, setError] = useState("");
  const [answer, setAnswer] = useState("");
  const [busy, setBusy] = useState(false);
  const fill = useFill();

  const submit = async () => {
    setError("");
    setAnswer("");
    if (!EMAIL.test(email.trim())) {
      setFieldError("Enter a valid email address.");
      return;
    }
    setBusy(true);
    try {
      const result = await request("/api/auth/reset_password", { method: "POST", body: { email: email.trim() } });
      setAnswer(result?.message ?? "");
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const toLogin = () => navigation.popTo("Login");

  return (
    <AuthPage
      bar={
        <>
          <BackPill title={t("Back to Log in")} onPress={toLogin} />
          <Brand boxed />
        </>
      }
      heading={
        <View style={styles.heading}>
          <View style={styles.forgot}>
            <View style={[styles.mailBox, { backgroundColor: c.primary }]}>
              <Mail size={28} color={c.onPrimary} />
              <View style={[styles.lockDot, { backgroundColor: c.card, borderColor: c.border }]}>
                <Lock size={12} color={c.text} />
              </View>
            </View>
            <View style={styles.grow}>
              <Title mark="?">{t("Forgot password")}</Title>
            </View>
          </View>
          <Txt variant="sm" color={c.muted}>
            {t("Enter the email address on your HooyRent account and we will send you a reset link.")}
          </Txt>
        </View>
      }
      foot={
        <Txt variant="xs" color={c.muted} center>
          {t("Remembered your password?")} <Link onPress={toLogin}>{t("Log in")}</Link>
        </Txt>
      }
    >
      <Field
        label={t("Email")}
        icon={Mail}
        fill={fill}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        value={email}
        error={fieldError ? t(fieldError) : undefined}
        onChangeText={(value) => {
          setEmail(value);
          setFieldError("");
        }}
        onSubmitEditing={submit}
      />
      {error ? <ErrorAlert description={t(error)} /> : null}
      {answer ? (
        <View accessibilityRole="alert" style={[styles.note, { borderColor: c.success, backgroundColor: c.successSubtle }]}>
          <Txt variant="sm" style={styles.grow}>
            {t(answer)}
          </Txt>
        </View>
      ) : null}
      <ArrowButton title={t("Request reset link")} icon={Send} busy={busy} onPress={submit} />
      <View style={[styles.note, { borderColor: c.border, backgroundColor: c.card }]}>
        <Info size={16} color={c.muted} />
        <Txt variant="xs" color={c.muted} style={styles.grow}>
          {t("Didn't get the email? Check your spam folder, or wait a minute and request a new link.")}
        </Txt>
      </View>
    </AuthPage>
  );
}

const styles = StyleSheet.create({
  grow: { flex: 1 },
  underline: { textDecorationLine: "underline" },
  top: { paddingHorizontal: 16, paddingBottom: 16, gap: 18 },
  bar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  sheetTop: { height: 24, borderTopLeftRadius: 24, borderTopRightRadius: 24, borderTopWidth: 1, alignItems: "center", justifyContent: "center" },
  handle: { width: 40, height: 4, borderRadius: 2 },
  sheet: { flexGrow: 1, paddingHorizontal: 16, paddingTop: 8, paddingBottom: 16, gap: 12 },
  foot: { paddingHorizontal: 16, paddingTop: 8 },
  pill: { flexDirection: "row", alignItems: "center", gap: 6, minHeight: 40, borderWidth: 1, borderRadius: 99, paddingHorizontal: 12 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  welcome: { flexDirection: "row", alignItems: "center", gap: 14 },
  heading: { gap: 8 },
  picture: { width: 128, borderWidth: 1, borderRadius: 14, padding: 12, gap: 7, transform: [{ rotate: "6deg" }] },
  pictureIcon: { width: 32, height: 32, borderRadius: 9, alignItems: "center", justifyContent: "center", marginBottom: 3 },
  stroke: { height: 7, borderRadius: 4 },
  shortStroke: { width: "65%" },
  pictureFoot: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 5 },
  pictureTag: { width: 48, height: 14, borderRadius: 7 },
  tick: { width: 20, height: 20, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  spread: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  roles: { flexDirection: "row", gap: 8 },
  role: { flex: 1, flexDirection: "row", alignItems: "center", gap: 8, borderWidth: 1, borderRadius: 14, padding: 10 },
  roleIcon: { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  pair: { flexDirection: "row", gap: 8, alignItems: "flex-start" },
  dial: { width: 112 },
  forgot: { flexDirection: "row", alignItems: "center", gap: 14 },
  mailBox: { width: 62, height: 62, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  lockDot: { position: "absolute", right: -6, bottom: -6, width: 26, height: 26, borderRadius: 13, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  note: { flexDirection: "row", gap: 10, borderWidth: 1, borderRadius: 14, padding: 12 },
});
