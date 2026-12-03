import { memo } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";

import { CHECKIN_RESULT } from "@/content/checkin";
import { haptics } from "@/lib/haptics";
import { grid, text, tone } from "@/theme/r5";
import { PersonCutout } from "@/features/person/PersonCutout";
import { Card, Chip, Tag, Txt, cardInk } from "@/ui/kit";
import { useDigitRoll, useReducedMotion } from "@/ui/motion";
import { DUR } from "@/ui/motion/motion-tokens";

import type { AdjustMode, WorkoutDiff } from "./checkin-logic";
import { MODE_ORDER, modeLabel } from "./result-model";

const ink = cardInk("lime");

/**
 * Today's plan after the check-in: the one lime card. Minutes roll when the pick changes.
 * The old number only shows when it really changed (audit C-03: `45 → 45` was noise).
 */
export const ChangeCard = memo(({ diff, lighter }: { diff: WorkoutDiff; lighter: boolean }) => {
  const roll = useDigitRoll(diff.afterMin);
  const reduced = useReducedMotion();
  const pose = lighter ? "rest" : "press";
  const changed = diff.afterMin !== diff.beforeMin;
  return (
    <Card tone="lime" size="hero" style={styles.card}>
      <View
        style={styles.copy}
        accessible
        accessibilityLabel={CHECKIN_RESULT.changeA11y(diff.title, diff.beforeMin, diff.afterMin)}
      >
        <View style={styles.tagRow}>
          <Tag tone="ink" label={changed ? CHECKIN_RESULT.changed : CHECKIN_RESULT.same} />
        </View>
        <Txt role="heading" header color={ink.strong} numberOfLines={2}>
          {diff.title}
        </Txt>
        <View style={styles.minutes}>
          <Animated.Text style={[text.metricLg, styles.number, roll]}>{diff.afterMin}</Animated.Text>
          <Txt role="subhead" color={ink.muted}>
            {CHECKIN_RESULT.min}
          </Txt>
          {changed ? (
            <Txt role="subhead" color={ink.muted} style={styles.struck}>
              {diff.beforeMin}
            </Txt>
          ) : null}
        </View>
      </View>
      {/* The athlete follows the pick: resting on a lighter day, pressing otherwise. Keyed, so a new pose fades in. */}
      <Animated.View key={pose} entering={reduced ? undefined : FadeIn.duration(DUR.quick)} style={styles.cutout}>
        <PersonCutout name={pose} size={104} />
      </Animated.View>
    </Card>
  );
});
ChangeCard.displayName = "ChangeCard";

type PillsProps = {
  readonly mode: AdjustMode;
  readonly shortMin: number;
  readonly onChange: (m: AdjustMode) => void;
};

/** Lighter · Keep plan · 20 min: three chips that wrap, never a rail (rule L-7). */
export const ModePills = memo(({ mode, shortMin, onChange }: PillsProps) => (
  <View style={styles.pills} accessibilityRole="radiogroup" accessibilityLabel={CHECKIN_RESULT.plansA11y}>
    {MODE_ORDER.map((id) => (
      <Chip
        key={id}
        label={modeLabel(id, shortMin)}
        selected={id === mode}
        onPress={() => {
          if (id !== mode) haptics.select();
          onChange(id);
        }}
      />
    ))}
  </View>
));
ModePills.displayName = "ModePills";

const styles = StyleSheet.create({
  card: { flexDirection: "row", alignItems: "flex-end", gap: grid.x3 },
  copy: { minWidth: 0, flex: 1, gap: grid.x1 },
  tagRow: { flexDirection: "row", marginBottom: grid.x1 },
  minutes: { flexDirection: "row", alignItems: "baseline", gap: grid.x2 },
  number: { color: tone.onAccent, fontVariant: ["tabular-nums"] },
  struck: { textDecorationLine: "line-through" },
  cutout: { marginRight: -grid.x2, marginBottom: -grid.x5 },
  pills: { flexDirection: "row", flexWrap: "wrap", gap: grid.x2 },
});
