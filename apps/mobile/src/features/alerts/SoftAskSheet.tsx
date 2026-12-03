import { useFocusEffect } from "expo-router";
import { useCallback } from "react";
import { Modal, Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ALERTS } from "@/content/alerts";
import { grid, radii, tone } from "@/theme/r5";

import { selectSoftAskDue, useAlertsStore } from "./alerts-store";
import { SoftAskBanner } from "./SoftAskBanner";

/**
 * Today: first open before the user answers → one-time sheet (prefs `inAppEnabled` null).
 * A11y: the backdrop is a sibling of the sheet, not its parent, so VoiceOver reaches Enable and
 * Not now (a wrapping `button` used to swallow both). `accessibilityViewIsModal` keeps focus in.
 */
export const SoftAskSheet = () => {
  const insets = useSafeAreaInsets();
  const hydrate = useAlertsStore((s) => s.hydrate);
  const due = useAlertsStore(selectSoftAskDue);
  const shown = useAlertsStore((s) => s.softAskShown);
  const enable = useAlertsStore((s) => s.enable);
  const dismiss = useAlertsStore((s) => s.dismissSoftAsk);

  useFocusEffect(
    useCallback(() => {
      void hydrate();
    }, [hydrate]),
  );

  const visible = due && !shown;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={() => void dismiss()}>
      <View style={styles.root}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={ALERTS.dismissA11y}
          onPress={() => void dismiss()}
          style={StyleSheet.absoluteFill}
        />
        <View accessibilityViewIsModal style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, grid.x4) + grid.x4 }]}>
          <SoftAskBanner
            showClose={false}
            onEnable={() => {
              useAlertsStore.getState().markSoftAskShown();
              void enable();
            }}
            onNotNow={() => void dismiss()}
          />
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: "flex-end", backgroundColor: tone.scrim },
  sheet: {
    padding: grid.x4,
    borderTopLeftRadius: radii.sheet,
    borderTopRightRadius: radii.sheet,
    backgroundColor: tone.canvas,
  },
});
