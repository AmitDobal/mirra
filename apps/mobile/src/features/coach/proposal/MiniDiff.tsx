import { ArrowRight, Minus, Target } from "lucide-react-native";
import { StyleSheet, Text, View } from "react-native";

import { grid, radii, text, tone } from "@/theme/r5";

import type { DiffPair, MiniValue } from "./proposal-model";

/** Mini card (r5): struck grey "before" or lime "after", big number + small unit. */
const MiniCard = ({ v, after }: { readonly v: MiniValue; readonly after: boolean }) => {
  const ink = after ? tone.onAccent : tone.textMuted;
  return (
    <View style={[styles.card, after ? styles.after : styles.before]}>
      <View style={styles.valueRow}>
        <Text
          numberOfLines={v.big ? 1 : 2}
          adjustsFontSizeToFit={v.big}
          minimumFontScale={0.6}
          style={[v.big ? styles.big : styles.text, { color: ink }, !after && styles.strike]}
        >
          {v.value}
        </Text>
        {v.unit ? <Text style={[styles.unit, { color: ink }]}>{v.unit}</Text> : null}
      </View>
      {v.caption ? (
        <Text numberOfLines={1} style={[styles.caption, { color: ink }]}>
          {v.caption}
        </Text>
      ) : null}
    </View>
  );
};

/** One before → after pair (or a lone lime card for something added). */
export const PairRow = ({ pair }: { readonly pair: DiffPair }) => (
  <View accessible accessibilityLabel={pair.a11y} style={styles.pairWrap}>
    {pair.label ? <Text style={styles.label}>{pair.label}</Text> : null}
    <View style={styles.pair}>
      {pair.before ? (
        <>
          <MiniCard v={pair.before} after={false} />
          <ArrowRight size={20} color={tone.accent} strokeWidth={2.5} />
        </>
      ) : null}
      <MiniCard v={pair.after} after />
    </View>
  </View>
);

/** s65 `− Plank` chip. */
export const RemovedChip = ({ label }: { readonly label: string }) => (
  <View style={[styles.chip, styles.removed]} accessible accessibilityLabel={`Remove ${label}`}>
    <Minus size={14} color={tone.textMuted} strokeWidth={2.5} />
    <Text numberOfLines={1} style={[styles.chipText, styles.removedText]}>
      {label}
    </Text>
  </View>
);

/** s65 lavender impact chip (`Still Feb 18`); a11y reads the full server line. */
export const ImpactChip = ({ label, line }: { readonly label: string; readonly line: string }) => (
  <View style={[styles.chip, styles.impact]} accessible accessibilityLabel={line}>
    <Target size={14} color={tone.onAccent2} strokeWidth={2.5} />
    <Text numberOfLines={1} style={[styles.chipText, styles.impactText]}>
      {label}
    </Text>
  </View>
);

const styles = StyleSheet.create({
  pairWrap: { gap: grid.x2 },
  label: { ...text.bodySm, color: tone.textMuted },
  pair: { flexDirection: "row", alignItems: "center", gap: grid.x2 },
  card: {
    flex: 1,
    minWidth: 0,
    minHeight: 56,
    alignItems: "center",
    justifyContent: "center",
    padding: grid.x3,
    borderRadius: radii.tile,
  },
  before: { backgroundColor: tone.cardRaised },
  after: { backgroundColor: tone.accent },
  valueRow: { flexDirection: "row", alignItems: "baseline", justifyContent: "center", gap: grid.x1, maxWidth: "100%" },
  big: { ...text.metric, flexShrink: 1 },
  text: { ...text.buttonSm, flexShrink: 1, textAlign: "center" },
  strike: { textDecorationLine: "line-through" },
  unit: { ...text.caption },
  caption: { ...text.caption, marginTop: 2 },
  chip: {
    height: 32,
    maxWidth: "100%",
    flexDirection: "row",
    alignItems: "center",
    gap: grid.x1,
    paddingHorizontal: grid.x3,
    borderRadius: radii.pill,
  },
  removed: { backgroundColor: tone.cardRaised },
  impact: { backgroundColor: tone.accent2 },
  chipText: { ...text.buttonSm, flexShrink: 1 },
  removedText: { color: tone.textBody },
  impactText: { color: tone.onAccent2 },
});
