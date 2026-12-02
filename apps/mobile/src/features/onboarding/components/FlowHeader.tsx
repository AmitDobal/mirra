import { ChevronLeft } from "lucide-react-native";
import { useEffect } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";

import { color, font, radius, type } from "@/theme/tokens";
import { useReducedMotion } from "@/ui/motion";

import {
  FLOW_FILL_MS,
  headerA11yLabel,
  headerSegments,
  type HeaderSectionId,
  type HeaderSegment,
  type SectionInput,
} from "./flow-header-model";

type FlowHeaderProps = {
  /** 1-based question in the visible flow (spoken only; no visible counter). */
  readonly index: number;
  /** Visible questions for this user (changes when the flow adapts). */
  readonly total: number;
  readonly section: HeaderSectionId;
  readonly sections: readonly SectionInput[];
  readonly onBack: () => void;
};

const EASE = Easing.out(Easing.cubic);
/** Rough caps advance at label-caps size + tracking, so a short section never clips its name. */
const CAPS_CHAR_PT = 8;

/** One pill segment: width ∝ its questions, lime fill = reached / size; both animate 320 ms. */
const Segment = ({ seg, reduced }: { seg: HeaderSegment; reduced: boolean }) => {
  const grow = useSharedValue(seg.weight);
  const fill = useSharedValue(seg.fill);
  useEffect(() => {
    const to = (v: number) => (reduced ? v : withTiming(v, { duration: FLOW_FILL_MS, easing: EASE }));
    grow.value = to(seg.weight);
    fill.value = to(seg.fill);
  }, [grow, fill, seg.weight, seg.fill, reduced]);
  const trackStyle = useAnimatedStyle(() => ({ flexGrow: grow.value }));
  const fillStyle = useAnimatedStyle(() => ({ width: `${fill.value * 100}%` }));
  return (
    <Animated.View style={[styles.track, trackStyle]}>
      <Animated.View style={[styles.fill, fillStyle]} />
    </Animated.View>
  );
};

/** Section caps under the bar, aligned with their segment; the current one is lime. */
const SectionLabel = ({ seg }: { seg: HeaderSegment }) => {
  const grow = useSharedValue(seg.weight);
  useEffect(() => {
    grow.value = withTiming(seg.weight, { duration: FLOW_FILL_MS, easing: EASE });
  }, [grow, seg.weight]);
  const style = useAnimatedStyle(() => ({ flexGrow: grow.value }));
  return (
    <Animated.View style={[styles.labelSlot, { minWidth: seg.label.length * CAPS_CHAR_PT }, style]}>
      <Text numberOfLines={1} ellipsizeMode="clip" style={[styles.label, seg.active ? styles.labelActive : null]}>
        {seg.label}
      </Text>
    </Animated.View>
  );
};

/**
 * Quiz header v3 (Stitch s03c, arch v3 §1.3, PM: no visible `n/N`): 40 pt round back
 * button, three proportional pill segments (6 pt, 4 pt gaps) with per-section lime fill,
 * `YOU` `TRAINING` `PLAN` caps underneath. Screen readers hear "Question n of N, Section".
 */
export const FlowHeader = ({ index, total, section, sections, onBack }: FlowHeaderProps) => {
  const reduced = useReducedMotion();
  const segments = headerSegments(sections);
  const label = headerA11yLabel(index, total, section);
  return (
    <View>
      <View style={styles.row}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go back"
          onPress={onBack}
          hitSlop={8}
          style={({ pressed }) => [styles.back, pressed ? styles.pressed : null]}
        >
          <ChevronLeft color={color.onSurface} size={22} />
        </Pressable>
        <View
          accessible
          accessibilityRole="progressbar"
          accessibilityLabel={label}
          accessibilityValue={{ min: 0, max: total, now: Math.min(index, total) }}
          style={styles.bar}
        >
          {segments.map((seg) => (
            <Segment key={seg.id} seg={seg} reduced={reduced} />
          ))}
        </View>
      </View>
      <View style={styles.labels} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        {segments.map((seg) => (
          <SectionLabel key={seg.id} seg={seg} />
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  row: { height: 48, flexDirection: "row", alignItems: "center" },
  back: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: color.surfaceContainerHigh,
  },
  pressed: { transform: [{ scale: 0.95 }] },
  bar: { flex: 1, marginLeft: 12, flexDirection: "row", alignItems: "center", gap: 4 },
  track: {
    flexBasis: 0,
    height: 6,
    borderRadius: radius.full,
    overflow: "hidden",
    backgroundColor: color.surfaceContainerHighest,
  },
  fill: { height: "100%", borderRadius: radius.full, backgroundColor: color.primaryFixed },
  labels: { marginTop: 6, paddingLeft: 52, flexDirection: "row", gap: 4 },
  labelSlot: { flexBasis: 0, overflow: "visible" },
  label: {
    fontFamily: font.labelBold,
    fontSize: type.labelCaps.size,
    lineHeight: type.labelCaps.line,
    letterSpacing: type.labelCaps.size * type.labelCaps.tracking,
    textTransform: "uppercase",
    color: color.outline,
  },
  labelActive: { color: color.primaryFixed },
});
