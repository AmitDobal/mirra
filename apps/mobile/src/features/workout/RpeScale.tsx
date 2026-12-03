import { memo, useCallback } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Animated from "react-native-reanimated";

import { COMPLETE, RPE_INFO, RPE_WORDS } from "@/content/workout-copy";
import { haptics } from "@/lib/haptics";
import { grid, layout, radii, text, tone } from "@/theme/r5";
import { Card, Txt } from "@/ui/kit";
import { useDigitRoll, useSelectSpring } from "@/ui/motion";
import { InfoButton } from "@/ui/visual";

import { rpeTone, type RpeTone } from "./complete-model";

const STEPS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const;

/** Number ink per fill: ink on lime and lilac, muted on the empty track. */
const INK: Record<RpeTone, string> = {
  selected: tone.onAccent2,
  off: tone.textMuted,
  lime50: tone.text,
  lime60: tone.text,
  lime80: tone.onAccent,
  lime: tone.onAccent,
};

/** Lime ramps up to the pick, the pick is lilac (data, not an action), the rest is the track. */
const FILL: Record<RpeTone, string> = {
  selected: tone.accent2,
  off: tone.field,
  lime50: `${tone.accent}80`,
  lime60: `${tone.accent}99`,
  lime80: `${tone.accent}cc`,
  lime: tone.accent,
};

const Segment = memo(({ n, rpe, onPick }: { n: number; rpe: number | null; onPick: (n: number) => void }) => {
  const look = rpeTone(n, rpe);
  const selected = look === "selected";
  const spring = useSelectSpring(selected);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Effort ${n} of 10`}
      accessibilityHint={RPE_WORDS[n]}
      accessibilityState={{ selected }}
      onPress={() => onPick(n)}
      style={styles.hit}
    >
      <Animated.View style={[styles.seg, { backgroundColor: FILL[look] }, selected ? styles.picked : null, spring]}>
        <Txt role="caption" color={INK[look]} style={styles.num}>
          {n}
        </Txt>
      </Animated.View>
    </Pressable>
  );
});
Segment.displayName = "RpeSegment";

type Props = {
  readonly rpe: number | null;
  readonly onPick: (n: number) => void;
};

/**
 * "How hard?" (r5, audit W-03): ten numbered steps with the ends named, and the picked step
 * shown as a word. Nothing picked = the ask (`Tap one`), never an empty dash.
 */
export const RpeScale = memo(({ rpe, onPick }: Props) => {
  const pick = useCallback(
    (n: number) => {
      if (n !== rpe) haptics.select();
      onPick(n);
    },
    [rpe, onPick],
  );
  const word = rpe != null ? (RPE_WORDS[rpe] ?? "") : COMPLETE.tapOne;
  const roll = useDigitRoll(word);
  return (
    <Card>
      <View style={styles.head}>
        <View style={styles.ask}>
          <Txt role="subhead" ink="strong">
            {COMPLETE.howHard}
          </Txt>
          <InfoButton text={RPE_INFO} accessibilityLabel="What the scale means" />
        </View>
        <Animated.View style={roll}>
          <Txt role="subhead" color={rpe != null ? tone.accent2 : tone.textMuted}>
            {word}
          </Txt>
        </Animated.View>
      </View>
      <View style={styles.scale}>
        {STEPS.map((n) => (
          <Segment key={n} n={n} rpe={rpe} onPick={pick} />
        ))}
      </View>
      <View style={styles.ends}>
        <Txt role="bodySm" ink="muted">
          {COMPLETE.easy}
        </Txt>
        <Txt role="bodySm" ink="muted">
          {COMPLETE.max}
        </Txt>
      </View>
    </Card>
  );
});
RpeScale.displayName = "RpeScale";

const styles = StyleSheet.create({
  head: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: layout.tapMin },
  ask: { flexDirection: "row", alignItems: "center", gap: grid.x2 },
  scale: { flexDirection: "row", alignItems: "center", gap: grid.x1 },
  /** 44 pt touch height around a 32 pt segment (40 pt when picked). */
  hit: { flex: 1, height: layout.tapMin, justifyContent: "center" },
  seg: { height: 32, borderRadius: radii.thumb / 2, alignItems: "center", justifyContent: "center" },
  num: { fontFamily: text.label.fontFamily },
  picked: { height: 40 },
  ends: { flexDirection: "row", justifyContent: "space-between" },
});
