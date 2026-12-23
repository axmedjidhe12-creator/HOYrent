// A home's photographs over the whole screen: nothing cut off, swiped between, tapped to come closer.
import { useRef, useState } from "react";
import { FlatList, Image, Modal, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { X } from "lucide-react-native";

import { photo } from "./config";
import { useLanguage } from "./i18n";
import { useTheme } from "./theme";
import { Txt } from "./ui";

const ZOOM = 2.5;

export function PhotoViewer({ images, start, onClose }) {
  const { c } = useTheme();
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const [index, setIndex] = useState(start);
  // Where across the picture it was tapped; null while the whole of it shows.
  const [zoomAt, setZoomAt] = useState(null);
  const close = useRef(null);
  const zoomed = zoomAt !== null;

  return (
    <Modal
      visible
      animationType="fade"
      backdropColor={c.viewer}
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={() => (zoomed ? setZoomAt(null) : onClose())}
    >
      <View style={[styles.fill, { backgroundColor: c.viewer }]}>
        {zoomed ? (
          <ScrollView
            ref={close}
            horizontal
            showsHorizontalScrollIndicator={false}
            onContentSizeChange={() =>
              close.current?.scrollTo({ x: Math.max(0, zoomAt * ZOOM - width / 2), animated: false })
            }
          >
            <Pressable accessibilityRole="imagebutton" accessibilityLabel={t("Tap the photo to zoom out")} onPress={() => setZoomAt(null)}>
              <Image source={photo(images[index])} resizeMode="contain" style={{ width: width * ZOOM, height }} />
            </Pressable>
          </ScrollView>
        ) : (
          <FlatList
            horizontal
            pagingEnabled
            data={images}
            keyExtractor={(uri) => uri}
            initialScrollIndex={index}
            getItemLayout={(_, at) => ({ length: width, offset: width * at, index: at })}
            showsHorizontalScrollIndicator={false}
            scrollEventThrottle={64}
            onScroll={(event) => {
              const at = Math.round(event.nativeEvent.contentOffset.x / width);
              setIndex(Math.max(0, Math.min(at, images.length - 1)));
            }}
            renderItem={({ item }) => (
              <Pressable
                accessibilityRole="imagebutton"
                accessibilityLabel={t("Tap the photo to zoom in")}
                onPress={(event) => setZoomAt(event.nativeEvent.locationX ?? width / 2)}
              >
                <Image source={photo(item)} resizeMode="contain" style={{ width, height }} />
              </Pressable>
            )}
          />
        )}

        <View style={[styles.top, { top: insets.top + 8 }]}>
          <View style={[styles.pill, { backgroundColor: c.scrim }]}>
            <Txt variant="sm" weight={600} color={c.white}>
              {index + 1} / {images.length}
            </Txt>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t("Close")}
            hitSlop={8}
            onPress={onClose}
            style={[styles.close, { backgroundColor: c.scrim }]}
          >
            <X size={22} color={c.white} />
          </Pressable>
        </View>
        <View style={[styles.hint, { bottom: insets.bottom + 16 }]}>
          <View style={[styles.pill, { backgroundColor: c.scrim }]}>
            <Txt variant="xs" color={c.white}>
              {t(zoomed ? "Tap the photo to zoom out" : "Tap the photo to zoom in")}
            </Txt>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, justifyContent: "center" },
  top: { position: "absolute", left: 12, right: 12, flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  pill: { borderRadius: 99, paddingHorizontal: 12, paddingVertical: 5 },
  close: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
  hint: { position: "absolute", left: 0, right: 0, alignItems: "center" },
});
