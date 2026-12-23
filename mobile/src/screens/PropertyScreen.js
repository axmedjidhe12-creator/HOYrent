// One home: photographs, facts and the button that joins its queue.
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from "react-native";
import { Bath, BedDouble, Check, Expand, KeyRound, MapPin, Maximize2 } from "lucide-react-native";

import { request } from "../api";
import { useAuth } from "../auth";
import { useFeedback } from "../feedback";
import { useLanguage } from "../i18n";
import { BackBar, openTab, Screen } from "../layout";
import { areaOf, formatPrice, imagesOf, ListingImage } from "../listings";
import { PhotoViewer } from "../photos";
import { useTheme } from "../theme";
import { Badge, Button, ErrorAlert, Spinner, StatusBadge, Txt, VerifiedBadge } from "../ui";
import { useData } from "../useData";

function Gallery({ images }) {
  const { c } = useTheme();
  const { t } = useLanguage();
  const { width } = useWindowDimensions();
  // The shape of most photographs, so little of one is cut off.
  const height = Math.round(width * 0.75);
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(null);
  return (
    <View style={{ height }}>
      <ScrollView
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={64}
        onScroll={(event) => setIndex(Math.round(event.nativeEvent.contentOffset.x / width))}
      >
        {(images.length ? images : [null]).map((uri, at) => (
          <Pressable
            key={uri ?? "none"}
            accessibilityRole="imagebutton"
            accessibilityLabel={t("View photo")}
            disabled={!uri}
            onPress={() => setOpen(at)}
          >
            <ListingImage uri={uri} style={{ width, height }} />
          </Pressable>
        ))}
      </ScrollView>
      {images.length ? (
        <>
          <Pressable
            accessibilityRole="button"
            onPress={() => setOpen(Math.min(index, images.length - 1))}
            style={[styles.expand, { backgroundColor: c.scrim }]}
          >
            <Expand size={13} color={c.white} />
            <Txt variant="xs" weight={600} color={c.white}>
              {t("View photo")}
            </Txt>
          </Pressable>
          <View style={[styles.counter, { backgroundColor: c.scrim }]}>
            <Txt variant="xs" weight={600} color={c.white}>
              {Math.min(index + 1, images.length)} / {images.length}
            </Txt>
          </View>
        </>
      ) : null}
      {open !== null ? <PhotoViewer images={images} start={open} onClose={() => setOpen(null)} /> : null}
    </View>
  );
}

function Stat({ icon: Icon, label, value }) {
  const { c } = useTheme();
  return (
    <View style={[styles.stat, { borderColor: c.border, backgroundColor: c.subtle }]}>
      <Icon size={18} color={c.muted} />
      <Txt weight={700}>{value}</Txt>
      <Txt variant="tiny" color={c.muted} center>
        {label}
      </Txt>
    </View>
  );
}

export default function PropertyScreen({ route, navigation }) {
  const { id } = route.params;
  const { c } = useTheme();
  const { t } = useLanguage();
  const { user } = useAuth();
  const { toast } = useFeedback();
  const [busy, setBusy] = useState(false);
  const { data: property, error, loading, reload } = useData(`/api/public/properties/${id}`);
  // The server answers with an error when the tenant is not in this queue.
  const position = useData(user ? `/api/queue/my-position/${id}` : null);

  const join = async () => {
    if (!user) {
      toast(t("Please sign in to join the rental queue."));
      navigation.navigate("Login", { back: true });
      return;
    }
    setBusy(true);
    try {
      const result = await request("/api/rental-requests", { method: "POST", body: { _property_id: id } });
      toast(t(result?.message || "Joined rental queue"), {
        type: "success",
        description: result?.queue_position ? t(`Your position: #${result.queue_position}`) : undefined,
      });
      openTab(navigation, "Queue");
    } catch (e) {
      toast(t("Could not join queue"), { type: "error", description: t(e.message) });
    } finally {
      setBusy(false);
    }
  };

  const header = <BackBar title={t("Property Details")} />;

  if (!property || property.error) {
    return (
      <Screen header={header} inset>
        <View style={styles.page}>
          {error || property?.error ? (
            <ErrorAlert
              title={t("Property not available")}
              description={t(error || property.message)}
              action={t("Try again")}
              onPress={reload}
            />
          ) : loading ? (
            <Spinner />
          ) : null}
        </View>
      </Screen>
    );
  }

  const places = [
    ["City", property.city],
    ["State / Province", property.stateprovince],
    ["Country", property.country],
  ];
  const canJoin = !["rented", "inactive"].includes(property.status);

  const bottom = (
    <>
      {property.status === "rented" ? (
        <Button title={t("Currently rented")} variant="soft" disabled />
      ) : position.data?.queue_position ? (
        <>
          <Txt variant="sm" weight={600} center>
            {t(`Your position: #${position.data.queue_position}`)}
          </Txt>
          <Button title={t("View my queue")} variant="outline" onPress={() => openTab(navigation, "Queue")} />
        </>
      ) : (
        <Button
          title={t(user ? "Join Queue" : "Sign in to Join Queue")}
          icon={KeyRound}
          busy={busy}
          disabled={!canJoin}
          onPress={join}
        />
      )}
      {!user ? (
        <Txt variant="xs" color={c.muted} center>
          {t("Free for tenants.")}{" "}
          <Txt
            variant="xs"
            color={c.muted}
            accessibilityRole="link"
            style={styles.underline}
            onPress={() => navigation.navigate("Signup", { role: "tenant", back: true })}
          >
            {t("Create an account")}
          </Txt>{" "}
          {t("to secure your spot.")}
        </Txt>
      ) : null}
    </>
  );

  return (
    <Screen header={header} bottom={bottom}>
      <Gallery images={imagesOf(property)} />
      <View style={styles.page}>
        <View style={styles.tags}>
          {property.is_verified ? <VerifiedBadge style={styles.middle} /> : null}
          {property.property_type ? <Badge label={t(property.property_type)} style={styles.middle} /> : null}
          {property.status === "rented" ? <StatusBadge value="rented" style={styles.middle} /> : null}
          <View style={styles.place}>
            <MapPin size={13} color={c.muted} />
            <Txt variant="xs" color={c.muted} numberOfLines={1} style={styles.shrink}>
              {areaOf(property) || t("Location not set")}
            </Txt>
          </View>
        </View>
        <View>
          <Txt variant="h2">{property.title}</Txt>
          <Txt variant="price">
            {formatPrice(property.price, property.currency)}
            <Txt variant="sm" color={c.muted}>
              {" "}
              {t("/ month")}
            </Txt>
          </Txt>
        </View>

        <View style={styles.stats}>
          <Stat icon={BedDouble} label={t("Bedrooms")} value={property.bedrooms ?? 0} />
          <Stat icon={Bath} label={t("Bathrooms")} value={property.bathrooms ?? 0} />
          <Stat icon={Maximize2} label={t("sqm Area")} value={property.area_sqm ?? "—"} />
        </View>

        <Txt variant="h3">{t("About this property")}</Txt>
        <Txt variant="sm" color={c.muted}>
          {property.description || t("No description provided.")}
        </Txt>

        {property.amenities?.length ? (
          <>
            <Txt variant="h3">{t("Amenities")}</Txt>
            <View style={styles.amenities}>
              {property.amenities.map((name) => (
                <View key={name} style={[styles.amenity, { backgroundColor: c.subtle, borderColor: c.border }]}>
                  <Check size={13} color={c.success} />
                  <Txt variant="xs" weight={500}>
                    {name}
                  </Txt>
                </View>
              ))}
            </View>
          </>
        ) : null}

        <Txt variant="h3">{t("Location")}</Txt>
        <View style={[styles.table, { borderColor: c.border }]}>
          {places.map(([label, value], index) => (
            <View key={label} style={[styles.cell, index > 0 && { borderLeftWidth: 1, borderLeftColor: c.border }]}>
              <Txt variant="tiny" color={c.muted} center>
                {t(label)}
              </Txt>
              <Txt variant="sm" weight={600} center>
                {value || "—"}
              </Txt>
            </View>
          ))}
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  page: { padding: 16, gap: 12 },
  middle: { alignSelf: "center" },
  expand: { position: "absolute", left: 12, bottom: 10, flexDirection: "row", alignItems: "center", gap: 5, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6 },
  counter: { position: "absolute", right: 12, bottom: 10, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 2 },
  tags: { flexDirection: "row", alignItems: "center", gap: 6 },
  place: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "flex-end", gap: 4 },
  shrink: { flexShrink: 1 },
  stats: { flexDirection: "row", gap: 8 },
  stat: { flex: 1, alignItems: "center", gap: 2, borderWidth: 1, borderRadius: 12, padding: 10 },
  amenities: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  amenity: { flexDirection: "row", alignItems: "center", gap: 5, borderWidth: 1, borderRadius: 99, paddingHorizontal: 10, paddingVertical: 5 },
  table: { flexDirection: "row", borderWidth: 1, borderRadius: 12 },
  cell: { flex: 1, padding: 10, gap: 2 },
  underline: { textDecorationLine: "underline" },
});
