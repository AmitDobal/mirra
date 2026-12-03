import { StyleSheet, Text, View } from "react-native";

import { grid, text } from "@/theme/r5";
import { ProgressFill } from "@/ui/motion/kit";
import { CountUpText } from "@/ui/visual/CountUpText";

import { Card, cardInk, type CardTone } from "./Card";

type Props = {
  /** Caps label, 1-2 words. */
  readonly label: string;
  /** The number. Counts up once on mount; a string renders as is. */
  readonly value: number | string;
  /** Small unit after the number (`kcal`, `min`, `g`). */
  readonly unit?: string;
  /** Target for the progress bar; omit for no bar. */
  readonly target?: number;
  readonly tone?: CardTone;
  readonly onPress?: () => void;
  /** Full sentence for VoiceOver (`1,180 kcal left of 2,400`). */
  readonly accessibilityLabel?: string;
};

const BAR: Record<CardTone, "lime" | "lilac" | "ink"> = {
  surface: "lime",
  raised: "lime",
  lime: "ink",
  lilac: "ink",
};

/**
 * Stat tile (spec r5-revamp §4.3): caps label, big number + unit on one baseline, optional
 * bar. Half width in a row of two; the number shrinks before it wraps.
 */
export const StatTile = ({ label, value, unit, target, tone = "surface", onPress, accessibilityLabel }: Props) => {
  const ink = cardInk(tone);
  const numeric = typeof value === "number";
  return (
    <Card tone={tone} onPress={onPress} accessibilityLabel={accessibilityLabel ?? label} style={styles.flex}>
      <View accessible={!onPress} accessibilityLabel={accessibilityLabel} style={styles.stack}>
        <Text numberOfLines={1} style={[text.label, { color: ink.muted }]}>
          {label}
        </Text>
        <View style={styles.row}>
          {numeric ? (
            <CountUpText value={value} numberOfLines={1} style={[text.metric, styles.number, { color: ink.strong }]} />
          ) : (
            <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={[text.metric, styles.number, { color: ink.strong }]}>
              {value}
            </Text>
          )}
          {unit ? (
            <Text numberOfLines={1} style={[text.bodySm, styles.unit, { color: ink.muted }]}>
              {unit}
            </Text>
          ) : null}
        </View>
        {numeric && target !== undefined ? <ProgressFill value={value} target={target} tone={BAR[tone]} height={6} /> : null}
      </View>
    </Card>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  stack: { gap: grid.x2 },
  row: { flexDirection: "row", alignItems: "baseline", gap: grid.x1 },
  number: { flexShrink: 1 },
  unit: { flexShrink: 0 },
});
