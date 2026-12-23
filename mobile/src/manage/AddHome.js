// A landlord adds a home: the details the website asks for, and photographs from the phone.
import { useState } from "react";
import { Image, Pressable, StyleSheet, View } from "react-native";
import { ImagePlus, X } from "lucide-react-native";

import { COUNTRIES } from "../../../frontend/src/data/countries";
import { upload } from "../api";
import { useAuth } from "../auth";
import { pickPictures } from "../device";
import { useFeedback } from "../feedback";
import { useLanguage } from "../i18n";
import { BackBar, goBack, Screen } from "../layout";
import { useTheme } from "../theme";
import { Button, Card, ErrorAlert, Field, Select, Spinner, Txt } from "../ui";
import { PlanNotice, useMySubscription } from "./Subscription";
import { useLandlordProfile, VerifyNotice } from "./Verify";

const TYPES = ["Apartment", "House", "Villa", "Studio", "Room", "Other"];
const CURRENCIES = ["ETB", "USD", "EUR", "SOS"];
// Like the website: 3 to 12 photographs.
const MIN_PICTURES = 3;
const MAX_PICTURES = 12;

const EMPTY = {
  title: "",
  type: "Apartment",
  price: "",
  currency: "ETB",
  bedrooms: "",
  bathrooms: "",
  area: "",
  description: "",
  address: "",
  city: "",
  state: "",
  country: "Ethiopia",
  zip: "",
};

const digits = (value) => value.replace(/\D/g, "");
const amount = (value) => value.replace(/[^0-9.]/g, "").replace(/(\..*)\./g, "$1");

export default function AddHomeScreen({ navigation }) {
  const { c } = useTheme();
  const { t } = useLanguage();
  const { toast } = useFeedback();
  const { user } = useAuth();
  const mine = useLandlordProfile(user);
  const plan = useMySubscription(user);
  const [form, setForm] = useState(EMPTY);
  const [pictures, setPictures] = useState([]);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const set = (name, clean = (value) => value) => (value) => {
    setForm((current) => ({ ...current, [name]: clean(value) }));
    setErrors((current) => ({ ...current, [name]: undefined }));
  };

  const choose = async () => {
    const room = MAX_PICTURES - pictures.length;
    if (room <= 0) return;
    try {
      const chosen = await pickPictures(room);
      setPictures((current) => [...current, ...chosen].slice(0, MAX_PICTURES));
      setErrors((current) => ({ ...current, pictures: undefined }));
    } catch (e) {
      toast(t("Could not open the pictures"), { type: "error", description: t(e.message) });
    }
  };

  const send = async () => {
    const found = {};
    if (!form.title.trim()) found.title = t("Title is required");
    if (!form.price.trim() || Number(form.price) <= 0) found.price = t("Monthly Rent is required");
    if (pictures.length < MIN_PICTURES) found.pictures = t("Add at least 3 photos");
    setErrors(found);
    // The photos sit at the bottom of the page, so say it out loud as well.
    if (found.pictures) toast(found.pictures, { type: "error" });
    if (Object.keys(found).length) return;

    setBusy(true);
    try {
      const body = new FormData();
      body.append("_title", form.title.trim());
      body.append("_description", form.description.trim());
      body.append("_address", form.address.trim());
      body.append("_city", form.city.trim());
      body.append("_stateprovince", form.state.trim());
      body.append("_country", form.country.trim());
      body.append("_zippostal_code", form.zip.trim());
      body.append("_price", form.price);
      body.append("_currency", form.currency);
      body.append("_bedrooms", form.bedrooms);
      body.append("_bathrooms", form.bathrooms);
      body.append("_area_sqm", form.area);
      body.append("_property_type", form.type);
      body.append("_images", "[]");
      pictures.forEach((asset, at) => {
        // The browser preview hands over a File; the phone, where the picture is.
        body.append(
          "file",
          asset.file ?? { uri: asset.uri, name: asset.fileName ?? `home-${at + 1}.jpg`, type: asset.mimeType ?? "image/jpeg" },
        );
      });
      await upload("/api/properties", body, "POST");
      toast(t("Your home was sent for verification"), {
        type: "success",
        description: t("It will show in Browse once it is verified."),
      });
      goBack(navigation);
    } catch (e) {
      toast(t("Could not send the home"), { type: "error", description: t(e.message) });
    } finally {
      setBusy(false);
    }
  };

  // Whatever way this page was reached, nobody gets the form without a verified landlord profile.
  if (mine.status !== "verified") {
    return (
      <Screen header={<BackBar title={t("Add a home")} />} inset>
        <View style={styles.page}>
          {mine.error ? <ErrorAlert description={t(mine.error)} action={t("Try again")} onPress={mine.reload} /> : null}
          {!mine.status && !mine.error && mine.loading ? <Spinner /> : null}
          <VerifyNotice
            status={mine.status}
            reason={mine.profile?.rejection_reason}
            onPress={() => navigation.replace("Verify")}
          />
        </View>
      </Screen>
    );
  }

  // Then a plan that is active and has room, like the website: the server refuses a home without one.
  if (plan.needed && (!plan.data || plan.stop)) {
    return (
      <Screen header={<BackBar title={t("Add a home")} />} inset>
        <View style={styles.page}>
          {plan.error ? <ErrorAlert description={t(plan.error)} action={t("Try again")} onPress={plan.reload} /> : null}
          {!plan.data && !plan.error ? <Spinner /> : null}
          <PlanNotice stop={plan.stop} onPress={() => navigation.replace("Subscription")} />
        </View>
      </Screen>
    );
  }

  const usage = plan.data?.usage;

  return (
    <Screen
      header={<BackBar title={t("Add a home")} />}
      inset
      bottom={<Button title={t("Send for verification")} busy={busy} onPress={send} />}
    >
      <View style={styles.page}>
        {plan.data ? (
          <Card style={styles.group}>
            <Txt variant="h3">{t("Subscription usage")}</Txt>
            <Txt variant="sm" color={c.muted}>
              {usage?.limit == null ? t("Unlimited properties") : t(`${usage.current} of ${usage.limit} slots used`)}
              {plan.data.plan?.name ? ` · ${plan.data.plan.name}` : ""}
            </Txt>
          </Card>
        ) : null}
        <Card style={styles.group}>
          <Txt variant="h3">{t("Basic Information")}</Txt>
          <Field
            label={`${t("Title")} *`}
            placeholder={t("Property title")}
            value={form.title}
            onChangeText={set("title")}
            error={errors.title}
          />
          <Select
            label={`${t("Property Type")} *`}
            value={form.type}
            onChange={set("type")}
            options={TYPES.map((type) => ({ key: type, value: type, label: t(type) }))}
          />
          <View style={styles.pair}>
            <Field
              label={`${t("Monthly Rent")} *`}
              placeholder="0"
              keyboardType="numeric"
              value={form.price}
              onChangeText={set("price", amount)}
              error={errors.price}
              style={styles.grow}
            />
            <Select
              label={t("Currency")}
              value={form.currency}
              onChange={set("currency")}
              options={CURRENCIES.map((code) => ({ key: code, value: code, label: code }))}
              style={styles.currency}
            />
          </View>
          <View style={styles.pair}>
            <Field
              label={t("Bedrooms")}
              placeholder="0"
              keyboardType="numeric"
              value={form.bedrooms}
              onChangeText={set("bedrooms", digits)}
              style={styles.grow}
            />
            <Field
              label={t("Bathrooms")}
              placeholder="0"
              keyboardType="numeric"
              value={form.bathrooms}
              onChangeText={set("bathrooms", digits)}
              style={styles.grow}
            />
          </View>
          <Field
            label={t("Area (sqm)")}
            placeholder="0"
            keyboardType="numeric"
            value={form.area}
            onChangeText={set("area", amount)}
          />
        </Card>

        <Card style={styles.group}>
          <Txt variant="h3">{t("Location & Description")}</Txt>
          <Field
            label={t("Description")}
            placeholder={t("Describe the property")}
            multiline
            value={form.description}
            onChangeText={set("description")}
          />
          <Field
            label={t("Address")}
            placeholder={t("Street address")}
            value={form.address}
            onChangeText={set("address")}
          />
          <Field label={t("City")} placeholder={t("City")} value={form.city} onChangeText={set("city")} />
          <Field
            label={t("State / Province")}
            placeholder={t("State or Province")}
            value={form.state}
            onChangeText={set("state")}
          />
          <Select
            label={t("Country")}
            value={form.country}
            onChange={set("country")}
            options={COUNTRIES.map((country) => ({ key: country.code, value: country.name, label: t(country.name) }))}
          />
          <Field
            label={t("Zip / Postal Code")}
            placeholder={t("Postal code")}
            value={form.zip}
            onChangeText={set("zip")}
          />
        </Card>

        <Card style={styles.group}>
          <View style={styles.titleRow}>
            <Txt variant="h3" style={styles.grow}>
              {t("Photos")}
            </Txt>
            <Txt variant="xs" color={c.muted}>
              {t(`${pictures.length} of ${MAX_PICTURES} photos`)}
            </Txt>
          </View>
          <Txt variant="xs" color={errors.pictures ? c.danger : c.muted}>
            {errors.pictures || t("Add at least 3 photos")}
          </Txt>
          {pictures.length ? (
            <View style={styles.pictures}>
              {pictures.map((asset, at) => (
                <View key={asset.assetId ?? asset.uri} style={styles.thumbWrap}>
                  <Image source={{ uri: asset.uri }} style={[styles.thumb, { backgroundColor: c.mutedSurface }]} />
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={t("Remove photo")}
                    hitSlop={8}
                    onPress={() => setPictures((current) => current.filter((_, index) => index !== at))}
                    style={[styles.remove, { backgroundColor: c.popover, borderColor: c.border }]}
                  >
                    <X size={12} color={c.text} />
                  </Pressable>
                </View>
              ))}
            </View>
          ) : null}
          {pictures.length < MAX_PICTURES ? (
            <Button title={t("Add photos")} variant="outline" icon={ImagePlus} onPress={choose} />
          ) : null}
        </Card>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  page: { gap: 14, padding: 16 },
  group: { gap: 12 },
  pair: { flexDirection: "row", gap: 10, alignItems: "flex-start" },
  grow: { flex: 1 },
  currency: { width: 112 },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  pictures: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  thumbWrap: { width: 76, height: 76 },
  thumb: { width: 76, height: 76, borderRadius: 10 },
  remove: {
    position: "absolute",
    top: -6,
    right: -6,
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});
