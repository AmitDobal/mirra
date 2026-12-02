import { StyleSheet, Text, View } from "react-native";

import { rebuildCopy as t } from "@/content/rebuild";
import { MOTION_CLIPS } from "@/motion/clips.generated";
import { color, font } from "@/theme/tokens";
import { MotionClip } from "@/ui/motion";

const THINK = MOTION_CLIPS["volt-think"];
/** Spec §5: `volt-think` in a 300 pt slot, looping only while the rebuild runs. */
const SLOT = 300;

/** s66 loading: Volt thinks (clip; poster under reduced motion) + `Rebuilding…`. Unmounts when done. */
export const RebuildLoading = () => (
  <View style={styles.wrap} accessibilityLiveRegion="polite">
    <View style={styles.slot} pointerEvents="none">
      <MotionClip source={THINK.source} poster={THINK.poster} aspect={THINK.w / THINK.h} loop bg="surface" />
    </View>
    <Text style={styles.text}>{t.loading}</Text>
  </View>
);

const styles = StyleSheet.create({
  wrap: { flex: 1, alignItems: "center", justifyContent: "center", gap: 8, paddingBottom: 48 },
  slot: { width: SLOT, maxWidth: "100%" },
  text: { fontFamily: font.headlineSemi, fontSize: 18, lineHeight: 24, color: color.onSurface },
});
