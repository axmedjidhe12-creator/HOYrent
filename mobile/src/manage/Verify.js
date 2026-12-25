// A landlord proves who they are: the ID number, a picture of the ID and a paper about the home.
// Until the people who verify landlords say yes, the landlord cannot open Properties.
import { useState } from "react";
import { Image, Pressable, StyleSheet, View } from "react-native";
import { Camera, FileText, Image as Pictures, ShieldAlert, ShieldCheck, ShieldQuestion, Upload } from "lucide-react-native";

import { upload } from "../api";
import { useAuth } from "../auth";
import { canPickFiles, MAX_PAPER_BYTES, pickFile, pickPicture } from "../device";
import { useFeedback } from "../feedback";
import { useLanguage } from "../i18n";
import { BackBar, goBack, Screen } from "../layout";
import { useTheme } from "../theme";
import { Button, Card, ErrorAlert, Field, Spinner, StatusBadge, Txt } from "../ui";
import { useData } from "../useData";
import { sectionOf } from "./sections";

const NO_PROFILE = "Landlord profile not found";

/**
 * Where a landlord stands: "none" (nothing sent yet), "pending", "verified" or "rejected".
 * `status` is null while that is not known yet, and for anyone who neither is a landlord nor may add homes.
 * The server asks a verified landlord profile of whoever adds a home, so this does too.
 */
export function useLandlordProfile(user) {
  const mine = user?.role === "Landlord" || Boolean(user && sectionOf("properties").create.allowed(user));
  const { data, error, loading, reload } = useData(mine ? "/api/landlords/me" : null);
  const none = error === NO_PROFILE;
  return {
    profile: data,
    status: data?.verification_status ?? (none ? "none" : null),
    error: none ? "" : error,
    loading,
    reload,
  };
}

const WORDS = {
  none: {
    title: "Verify your account",
    text: "Send your ID and a paper about the home. You can add homes once you are verified.",
    action: "Verify now",
    icon: ShieldQuestion,
  },
  pending: {
    title: "Waiting for verification",
    text: "We are checking your papers. Please wait 2–3 hours. You can add homes once you are verified.",
    action: "See status",
    icon: ShieldQuestion,
  },
  rejected: {
    title: "Verification was rejected",
    text: "Fix your papers and send them again.",
    action: "Fix and send again",
    icon: ShieldAlert,
  },
};

/** What to do next, for a landlord who is not verified yet. */
export function VerifyNotice({ status, reason, onPress }) {
  const { c } = useTheme();
  const { t } = useLanguage();
  const words = WORDS[status];
  if (!words) return null;
  const Icon = words.icon;
  const bad = status === "rejected";
  return (
    <Card style={[styles.notice, { borderColor: bad ? c.danger : c.warning }]}>
      <View style={styles.row}>
        <Icon size={22} color={bad ? c.danger : c.warning} />
        <Txt variant="h3" style={styles.grow}>
          {t(words.title)}
        </Txt>
      </View>
      <Txt variant="sm" color={c.muted}>
        {bad && reason ? t(reason) : t(words.text)}
      </Txt>
      {onPress ? <Button title={t(words.action)} onPress={onPress} /> : null}
    </Card>
  );
}

const hasFile = (files) => Array.isArray(files) && files.length > 0;

/** A picked file as the form keeps it, whether it came from the camera, the pictures or the files. */
const paperOf = (asset, fallback) => ({
  uri: asset.uri,
  name: asset.fileName ?? asset.name ?? fallback,
  type: asset.mimeType ?? "image/jpeg",
  size: asset.fileSize ?? asset.size ?? 0,
  file: asset.file,
});
// The browser preview hands over a File; the phone, where the file is.
const toForm = (paper) => paper.file ?? { uri: paper.uri, name: paper.name, type: paper.type };

/** One of the two answers to "Is the home yours?". */
function Choice({ title, help, selected, onPress }) {
  const { c } = useTheme();
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      accessibilityLabel={title}
      onPress={onPress}
      style={styles.choice}
    >
      <View style={[styles.radio, { borderColor: selected ? c.primary : c.borderInput }]}>
        {selected ? <View style={[styles.radioDot, { backgroundColor: c.primary }]} /> : null}
      </View>
      <View style={styles.grow}>
        <Txt variant="sm" weight={600}>
          {title}
        </Txt>
        <Txt variant="xs" color={c.muted}>
          {help}
        </Txt>
      </View>
    </Pressable>
  );
}

/** One paper: what it is, the file chosen (or the one already saved) and the ways to give one. */
function Paper({ label, help, paper, saved, error, onPick, onClear }) {
  const { c } = useTheme();
  const { t } = useLanguage();
  const named = paper?.name ?? saved?.filename;
  return (
    <View style={styles.paper}>
      <Txt variant="sm" weight={600}>
        {label} <Txt variant="sm" weight={600} color={c.danger}>*</Txt>
      </Txt>
      <Txt variant="xs" color={c.muted}>
        {help}
      </Txt>
      {paper && paper.type.startsWith("image/") ? (
        <Image source={{ uri: paper.uri }} style={[styles.preview, { backgroundColor: c.mutedSurface }]} />
      ) : null}
      {named && !(paper && paper.type.startsWith("image/")) ? (
        <View style={[styles.file, { borderColor: c.border, backgroundColor: c.subtle }]}>
          <FileText size={16} color={c.muted} />
          <Txt variant="xs" numberOfLines={1} style={styles.grow}>
            {named}
          </Txt>
        </View>
      ) : null}
      {error ? (
        <Txt variant="xs" color={c.danger}>
          {error}
        </Txt>
      ) : null}
      <View style={styles.row}>
        <Button title={t("Take photo")} icon={Camera} variant="outline" size="sm" onPress={() => onPick("camera")} style={styles.grow} />
        <Button
          title={t(paper || saved ? "Replace document" : "Upload document")}
          icon={canPickFiles ? Upload : Pictures}
          variant="outline"
          size="sm"
          onPress={() => onPick(canPickFiles ? "file" : "library")}
          style={styles.grow}
        />
      </View>
      {paper ? <Button title={t("Clear")} variant="outline" size="sm" onPress={onClear} /> : null}
    </View>
  );
}

/** The form, as the website has it: a first one, or the corrected one of a landlord who was turned down. */
function VerifyForm({ profile, onSent }) {
  const { c } = useTheme();
  const { t } = useLanguage();
  const { toast } = useFeedback();
  const [form, setForm] = useState({
    national_id: profile?.national_id ?? "",
    business_name: profile?.business_name ?? "",
    city: profile?.city ?? "",
    address: profile?.address ?? "",
    bio: profile?.bio ?? "",
    claim: profile?.ownership_claim ?? "owner",
  });
  const [papers, setPapers] = useState({ id: null, home: null });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const owner = form.claim === "owner";
  const homeField = owner ? "ownership_document" : "authorization_document";
  const set = (name) => (value) => {
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: undefined }));
  };
  const choose = (claim) => {
    setForm((current) => ({ ...current, claim }));
    setPapers((current) => ({ ...current, home: null }));
    setErrors((current) => ({ ...current, home: undefined }));
  };
  const clear = (name) => () => setPapers((current) => ({ ...current, [name]: null }));

  const pick = (name) => async (how) => {
    try {
      let paper = null;
      if (how === "file") {
        const asset = await pickFile();
        if (asset) paper = paperOf(asset, "document");
      } else {
        const picked = await pickPicture(how, true);
        if (picked?.denied) {
          toast(t("The camera is not allowed. Allow it in the phone's settings."), { type: "error" });
          return;
        }
        if (picked) paper = paperOf(picked.asset, "photo.jpg");
      }
      if (!paper) return;
      if (paper.size > MAX_PAPER_BYTES) {
        setErrors((current) => ({ ...current, [name]: t("File is larger than 10 MB") }));
        return;
      }
      setPapers((current) => ({ ...current, [name]: paper }));
      setErrors((current) => ({ ...current, [name]: undefined }));
    } catch (e) {
      toast(t("Could not open the pictures"), { type: "error", description: t(e.message) });
    }
  };

  const send = async () => {
    const found = {};
    if (!form.national_id.trim()) found.national_id = t("National ID is required");
    if (!papers.id && !hasFile(profile?.id_document)) found.id = t("Please upload your national ID document.");
    if (!papers.home && !hasFile(profile?.[homeField])) {
      found.home = t(owner ? "Please upload the proof that you own the home." : "Please upload the letter from the owner.");
    }
    setErrors(found);
    if (Object.keys(found).length) return;

    setBusy(true);
    try {
      const body = new FormData();
      if (profile) body.append("id", String(profile.id));
      body.append("_national_id", form.national_id.trim());
      body.append("_business_name", form.business_name.trim());
      body.append("_address", form.address.trim());
      body.append("_city", form.city.trim());
      body.append("_bio", form.bio.trim());
      body.append("_ownership_claim", form.claim);
      if (papers.id) body.append("id_file", toForm(papers.id));
      if (papers.home) body.append(owner ? "ownership_file" : "authorization_file", toForm(papers.home));
      await upload("/api/landlords", body, profile ? "PUT" : "POST");
      toast(t("Sent for verification"), { type: "success", description: t("We will tell you when it is checked.") });
      onSent();
    } catch (e) {
      toast(t("Could not send your papers"), { type: "error", description: t(e.message) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Card style={styles.group}>
        <Txt variant="h3">{t("Identity")}</Txt>
        <Field
          label={t("Business Name")}
          placeholder={t("Business or trade name")}
          value={form.business_name}
          onChangeText={set("business_name")}
        />
        <Field
          label={`${t("National ID")} *`}
          placeholder={t("National ID number")}
          value={form.national_id}
          onChangeText={set("national_id")}
          error={errors.national_id}
        />
        <Field label={t("City")} placeholder={t("City")} value={form.city} onChangeText={set("city")} />
      </Card>

      <Card style={styles.group}>
        <Txt variant="h3">{t("Profile")}</Txt>
        <Field label={t("Address")} placeholder={t("Full address")} multiline value={form.address} onChangeText={set("address")} />
        <Field label={t("Bio")} placeholder={t("Short introduction")} multiline value={form.bio} onChangeText={set("bio")} />
      </Card>

      <Card style={styles.group}>
        <View>
          <Txt variant="h3">{t("Documents")}</Txt>
          <Txt variant="xs" color={c.muted}>
            {t("Upload two files: your national ID, and one paper about the home.")}
          </Txt>
        </View>
        <View style={styles.paper}>
          <Txt variant="sm" weight={600}>
            {t("Is the home yours?")} <Txt variant="sm" weight={600} color={c.danger}>*</Txt>
          </Txt>
          <Txt variant="xs" color={c.muted}>
            {t("Choose one. It decides which paper you upload below.")}
          </Txt>
          <Choice
            selected={owner}
            title={t("Yes, I own it")}
            help={t("Upload your title deed or sale agreement")}
            onPress={() => choose("owner")}
          />
          <Choice
            selected={!owner}
            title={t("No, the owner lets me manage it")}
            help={t("Upload a letter or power of attorney signed by the owner")}
            onPress={() => choose("authorized")}
          />
        </View>
        <Paper
          label={t("National ID document")}
          help={t("Scan or photo of your national ID. PDF, image or Word file, up to 10 MB.")}
          paper={papers.id}
          saved={profile?.id_document?.at(-1)}
          error={errors.id}
          onPick={pick("id")}
          onClear={clear("id")}
        />
        <Paper
          label={owner ? t("Proof that you own the home") : t("Letter from the owner")}
          help={
            owner
              ? t("Title deed, sale agreement or municipality paper with your name on it.")
              : t("Power of attorney or a signed letter that lets you rent out the home.")
          }
          paper={papers.home}
          saved={profile?.[homeField]?.at(-1)}
          error={errors.home}
          onPick={pick("home")}
          onClear={clear("home")}
        />
      </Card>

      <Button title={t(profile ? "Update Profile" : "Submit for Verification")} busy={busy} onPress={send} />
    </>
  );
}

export default function VerifyScreen({ navigation }) {
  const { c } = useTheme();
  const { t } = useLanguage();
  const { user } = useAuth();
  const { profile, status, error, loading, reload } = useLandlordProfile(user);
  const edits = status === "none" || status === "rejected";

  return (
    <Screen
      header={<BackBar title={t("Verify your account")} />}
      inset
      refreshing={loading && Boolean(status)}
      onRefresh={reload}
    >
      <View style={styles.page}>
        {error ? <ErrorAlert description={t(error)} action={t("Try again")} onPress={reload} /> : null}
        {!status && !error ? <Spinner /> : null}

        {status === "verified" ? (
          <Card style={[styles.notice, { borderColor: c.success }]}>
            <View style={styles.row}>
              <ShieldCheck size={22} color={c.success} />
              <Txt variant="h3" style={styles.grow}>
                {t("You are verified")}
              </Txt>
              <StatusBadge value="verified" />
            </View>
            <Txt variant="sm" color={c.muted}>
              {t("You can now add homes.")}
            </Txt>
            <Button title={t("Go to Properties")} onPress={() => navigation.replace("Records", { section: "properties" })} />
          </Card>
        ) : null}

        {status === "pending" ? (
          <Card style={[styles.notice, { borderColor: c.warning }]}>
            <View style={styles.row}>
              <ShieldQuestion size={22} color={c.warning} />
              <Txt variant="h3" style={styles.grow}>
                {t("Waiting for verification")}
              </Txt>
              <StatusBadge value="pending" />
            </View>
            <Txt variant="sm" color={c.muted}>
              {t("We are checking your papers. Please wait 2–3 hours. You can add homes once you are verified.")}
            </Txt>
            <Button title={t("Back")} variant="outline" onPress={() => goBack(navigation)} />
          </Card>
        ) : null}

        {status === "rejected" ? (
          <VerifyNotice status="rejected" reason={profile?.rejection_reason} />
        ) : null}

        {edits ? <VerifyForm profile={profile} onSent={reload} /> : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  page: { padding: 16, gap: 14 },
  group: { gap: 12 },
  notice: { gap: 10, borderWidth: 1 },
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  grow: { flex: 1, minWidth: 0 },
  paper: { gap: 8 },
  preview: { width: "100%", height: 170, borderRadius: 10 },
  file: { flexDirection: "row", alignItems: "center", gap: 8, borderWidth: 1, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 9 },
  choice: { flexDirection: "row", alignItems: "flex-start", gap: 10, paddingVertical: 4 },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, alignItems: "center", justifyContent: "center", marginTop: 1 },
  radioDot: { width: 10, height: 10, borderRadius: 5 },
});
