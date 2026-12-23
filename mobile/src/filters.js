// The filters of the browse tab: one icon beside the search box, and a sheet with the choices.
import { Modal, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Bed, Building, Building2, House, LayoutGrid, SlidersHorizontal, Trees, X } from "lucide-react-native";

import { PRICE_RANGES, PROPERTY_TYPES } from "../../frontend/src/features/landing/utils/searchOptions";
import { useLanguage } from "./i18n";
import { useTheme } from "./theme";
import { Button, Chip, Txt } from "./ui";

const TYPE_ICONS = { Apartment: Building2, House, Villa: Trees, Studio: Building, Room: Bed, Other: LayoutGrid };

/** The icon; a number on it says how many filters are on. */
export function FilterButton({ count, onPress }) {
  const { c } = useTheme();
  const { t } = useLanguage();
  const on = count > 0;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t("Filters")}
      onPress={onPress}
      style={[styles.button, { backgroundColor: on ? c.accentSubtle : c.card, borderColor: on ? c.primary : c.border }]}
    >
      <SlidersHorizontal size={16} color={c.text} />
      {on ? (
        <View style={[styles.count, { backgroundColor: c.primary }]}>
          <Txt variant="tiny" weight={700} color={c.onPrimary}>
            {count}
          </Txt>
        </View>
      ) : null}
    </Pressable>
  );
}

function Group({ title, children }) {
  const { c } = useTheme();
  return (
    <View style={styles.group}>
      <Txt variant="xs" weight={600} color={c.muted}>
        {title}
      </Txt>
      <View style={styles.chips}>{children}</View>
    </View>
  );
}

/** `total` is how many homes match what is chosen now, or null while that loads. */
export function FilterSheet({ open, onClose, cities, city, price, type, total, onChange, onClear }) {
  const { c } = useTheme();
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();
  const any = !city && !type && (price ?? "any") === "any";
  const show = total === null ? t("Show homes") : t(total === 1 ? "Show 1 home" : `Show ${total} homes`);
  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.fill}>
        <Pressable accessibilityLabel={t("Close")} style={[styles.fill, { backgroundColor: c.scrim }]} onPress={onClose} />
        <View style={[styles.sheet, { backgroundColor: c.popover, borderColor: c.border, paddingBottom: insets.bottom + 16 }]}>
          <View style={[styles.handle, { backgroundColor: c.border }]} />
          <View style={styles.head}>
            <Txt variant="h2" style={styles.grow}>
              {t("Filters")}
            </Txt>
            {any ? null : (
              <Txt variant="xs" weight={600} color={c.accentText} accessibilityRole="button" onPress={onClear} style={styles.clear}>
                {t("Clear")}
              </Txt>
            )}
            <Pressable accessibilityRole="button" accessibilityLabel={t("Close")} hitSlop={10} onPress={onClose}>
              <X size={20} color={c.text} />
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
            <Group title={t("Location")}>
              <Chip label={t("All Locations")} active={!city} onPress={() => onChange({ city: undefined })} />
              {cities.map((name) => (
                <Chip key={name} label={name} active={city === name} onPress={() => onChange({ city: city === name ? undefined : name })} />
              ))}
            </Group>
            <Group title={t("Price")}>
              {PRICE_RANGES.map((range) => (
                <Chip
                  key={range.value}
                  label={t(range.label)}
                  active={(price ?? "any") === range.value}
                  onPress={() => onChange({ min_price: range.min || undefined, max_price: range.max || undefined })}
                />
              ))}
            </Group>
            <Group title={t("Type")}>
              {PROPERTY_TYPES.map((name) => (
                <Chip
                  key={name}
                  icon={TYPE_ICONS[name]}
                  label={t(name)}
                  active={type === name}
                  onPress={() => onChange({ property_type: type === name ? undefined : name })}
                />
              ))}
            </Group>
          </ScrollView>
          <Button title={show} onPress={onClose} />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, justifyContent: "flex-end" },
  grow: { flex: 1 },
  button: { width: 34, height: 34, borderRadius: 9, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  count: {
    position: "absolute",
    top: -6,
    right: -6,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    paddingHorizontal: 3,
    alignItems: "center",
    justifyContent: "center",
  },
  sheet: { maxHeight: "82%", borderTopLeftRadius: 24, borderTopRightRadius: 24, borderWidth: 1, paddingHorizontal: 16, paddingTop: 10, gap: 12 },
  handle: { alignSelf: "center", width: 40, height: 4, borderRadius: 2 },
  head: { flexDirection: "row", alignItems: "center", gap: 14 },
  clear: { textDecorationLine: "underline" },
  body: { gap: 16, paddingBottom: 4 },
  group: { gap: 8 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
});
