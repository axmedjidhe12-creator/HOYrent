// The property card of the two-column lists.
import { useState } from "react";
import { Image, Pressable, StyleSheet, useWindowDimensions, View } from "react-native";
import { MapPin } from "lucide-react-native";

import { photo } from "./config";
import { useLanguage } from "./i18n";
import { Logo } from "./layout";
import { useTheme } from "./theme";
import { Badge, Button, StatusBadge, Txt, VerifiedBadge } from "./ui";

export const formatPrice = (price, currency) =>
  price == null ? "Price on request" : `${Number(price).toLocaleString("en-US")} ${currency || "ETB"}`;

export const imagesOf = (property) => (property.images ?? []).map((image) => image.filepath).filter(Boolean);

/** "Hodan, Mogadishu": the neighbourhood and the city. */
export const areaOf = (property) => [property.address, property.city].filter(Boolean).join(", ");

const factsOf = (property) =>
  [
    `${Number(property.bedrooms) || 0}bd`,
    `${Number(property.bathrooms) || 0}ba`,
    property.area_sqm ? `${property.area_sqm}m²` : null,
  ]
    .filter(Boolean)
    .join(" · ");

/** A photograph, or the house-and-key mark when a home has none. */
export function ListingImage({ uri, style }) {
  const { c } = useTheme();
  if (uri) return <Image source={photo(uri)} resizeMode="cover" style={[styles.image, style]} />;
  return (
    <View style={[styles.image, styles.noImage, { backgroundColor: c.mutedSurface }, style]}>
      <Logo size={48} />
    </View>
  );
}

// The wider "Browse" cards name the neighbourhood too.
function PropertyCard({ property, width, showType, onPress }) {
  const { c } = useTheme();
  const { t } = useLanguage();
  return (
    <View style={[styles.card, { width, backgroundColor: c.card, borderColor: c.border }]}>
      <Pressable accessibilityRole="button" accessibilityLabel={property.title} onPress={onPress} style={styles.press}>
        <View>
          <ListingImage uri={imagesOf(property)[0]} style={styles.cover} />
          {/* One line when both fit; a long translation puts the second underneath. */}
          <View style={styles.badges}>
            {property.is_verified ? <VerifiedBadge /> : <View />}
            {property.status === "rented" ? (
              <StatusBadge value="rented" />
            ) : showType && property.property_type ? (
              <Badge label={t(property.property_type)} style={{ backgroundColor: c.card }} />
            ) : null}
          </View>
        </View>
        <View style={styles.body}>
          <Txt variant="sm" weight={600} numberOfLines={2}>
            {property.title}
          </Txt>
          <View style={styles.line}>
            <MapPin size={12} color={c.muted} />
            <Txt variant="xs" color={c.muted} numberOfLines={1} style={styles.shrink}>
              {(showType ? areaOf(property) : property.city) || t("Location not set")}
            </Txt>
          </View>
          <Txt variant="price" numberOfLines={1}>
            {formatPrice(property.price, property.currency)}
            <Txt variant="xs" color={c.muted}>
              {" "}
              {t("/ mo")}
            </Txt>
          </Txt>
          <Txt variant="xs" color={c.muted} numberOfLines={1}>
            {factsOf(property)}
          </Txt>
        </View>
      </Pressable>
      <Button title={t("View & Queue")} size="sm" onPress={onPress} style={styles.button} />
    </View>
  );
}

/** Homes side by side, two to a row. */
export function PropertyGrid({ properties, showType = false, onOpen }) {
  // Measured, so that two cards fit whatever room the page really has.
  const [room, setRoom] = useState(useWindowDimensions().width - 16 * 2);
  const width = Math.floor((room - 10) / 2);
  return (
    <View style={styles.grid} onLayout={(event) => setRoom(event.nativeEvent.layout.width)}>
      {properties.map((property) => (
        <PropertyCard
          key={property.id}
          property={property}
          width={width}
          showType={showType}
          onPress={() => onOpen(property.id)}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  image: { width: "100%" },
  noImage: { alignItems: "center", justifyContent: "center" },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  card: { borderWidth: 1, borderRadius: 14, overflow: "hidden", justifyContent: "space-between" },
  press: { flexGrow: 1 },
  cover: { aspectRatio: 4 / 3, height: undefined },
  badges: { position: "absolute", top: 8, left: 8, right: 8, flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", gap: 4 },
  body: { padding: 10, gap: 3 },
  line: { flexDirection: "row", alignItems: "center", gap: 3 },
  shrink: { flexShrink: 1 },
  button: { marginHorizontal: 10, marginBottom: 10 },
});
