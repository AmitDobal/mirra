import { StyleSheet, Text, View, useWindowDimensions } from "react-native";

import { brandCopy } from "@/content/onboarding-v3/brand";
import { MOTION_CLIPS } from "@/motion/clips.generated";
import { color, font, space, type } from "@/theme/tokens";
import { MotionClip } from "@/ui/motion";

import { ClipFeather } from "./ClipFeather";

const clip = MOTION_CLIPS["volt-welcome"];
/** Stitch s02e slot width (pt); the clip is 720 × 624 px, so ~300 pt tall. */
const SLOT_W = 350;
const BUBBLE_MAX_W = 320;
const TAIL = 7;

/**
 * S02e top: the `volt-welcome` loop (Volt breathes, day pills light) and Volt's bubble
 * 20 pt below it with an up tail. The bubble is the screen header for screen readers.
 */
export const WelcomeHero = () => {
  const { width } = useWindowDimensions();
  const slotW = Math.min(SLOT_W, width - space.margin * 2);
  const slotH = (slotW * clip.h) / clip.w;

  return (
    <View style={styles.root}>
      <View style={{ width: slotW, height: slotH }}>
        <MotionClip source={clip.source} poster={clip.poster} aspect={clip.w / clip.h} bg="surface" />
        <ClipFeather width={slotW} height={slotH} />
      </View>
      <View style={styles.bubble}>
        <View style={styles.tail} />
        <Text accessibilityRole="header" maxFontSizeMultiplier={1.3} style={styles.text}>
          {brandCopy.welcome.bubble}
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { alignItems: "center" },
  bubble: {
    marginTop: space.lg,
    maxWidth: BUBBLE_MAX_W,
    borderRadius: 20,
    paddingVertical: 14,
    paddingHorizontal: 18,
    backgroundColor: color.surfaceContainerHigh,
  },
  tail: {
    position: "absolute",
    top: -8,
    alignSelf: "center",
    width: 0,
    height: 0,
    borderLeftWidth: TAIL,
    borderRightWidth: TAIL,
    borderBottomWidth: 8,
    borderLeftColor: "transparent",
    borderRightColor: "transparent",
    borderBottomColor: color.surfaceContainerHigh,
  },
  text: {
    textAlign: "center",
    fontFamily: font.headlineSemi,
    fontSize: type.headlineMd.size,
    lineHeight: type.headlineMd.line,
    color: color.onSurface,
  },
});
