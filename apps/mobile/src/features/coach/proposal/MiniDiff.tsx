import { ArrowRight, Minus, Target } from "lucide-react-native";
import { StyleSheet, Text, View } from "react-native";

import { color, font } from "@/theme/tokens";

import type { DiffPair, MiniValue } from "./proposal-model";

/** s65 mini card: struck grey "before" or lime "after", big number + small unit. */
const MiniCard = ({ v, after }: { readonly v: MiniValue; readonly after: boolean }) => {
  const ink = after ? color.onPrimaryFixed : color.outline;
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
        {v.unit ? <Text style={[styles.unit, { color: ink }, after && styles.unitAfter]}>{v.unit}</Text> : null}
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
          <ArrowRight size={20} color={color.primaryFixed} strokeWidth={2.5} />
        </>
      ) : null}
      <MiniCard v={pair.after} after />
    </View>
  </View>
);

/** s65 `− Plank` chip. */
export const RemovedChip = ({ label }: { readonly label: string }) => (
  <View style={[styles.chip, styles.removed]} accessible accessibilityLabel={`Remove ${label}`}>
    <Minus size={14} color={color.outline} strokeWidth={2.5} />
    <Text numberOfLines={1} style={[styles.chipText, styles.removedText]}>
      {label}
    </Text>
  </View>
);

/** s65 lavender impact chip (`Still Feb 18`); a11y reads the full server line. */
export const ImpactChip = ({ label, line }: { readonly label: string; readonly line: string }) => (
  <View style={[styles.chip, styles.impact]} accessible accessibilityLabel={line}>
    <Target size={14} color={color.onSecondaryFixed} strokeWidth={2.5} />
    <Text numberOfLines={1} style={[styles.chipText, styles.impactText]}>
      {label}
    </Text>
  </View>
);

const styles = StyleSheet.create({
  pairWrap: { gap: 6 },
  label: { fontFamily: font.label, fontSize: 11, lineHeight: 14, color: color.onSurfaceVariant },
  pair: { flexDirection: "row", alignItems: "center", gap: 8 },
  card: {
    flex: 1,
    minWidth: 0,
    minHeight: 54,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 18,
  },
  before: { backgroundColor: color.surfaceContainerHigh },
  after: { backgroundColor: color.primaryFixed },
  valueRow: { flexDirection: "row", alignItems: "baseline", justifyContent: "center", gap: 4, maxWidth: "100%" },
  big: { flexShrink: 1, fontFamily: font.headline, fontSize: 30, lineHeight: 34 },
  text: { flexShrink: 1, fontFamily: font.headlineSemi, fontSize: 15, lineHeight: 19, textAlign: "center" },
  strike: { textDecorationLine: "line-through" },
  unit: { fontFamily: font.bodyMedium, fontSize: 12, lineHeight: 16 },
  unitAfter: { fontFamily: font.bodySemi },
  caption: { marginTop: 2, fontFamily: font.body, fontSize: 11, lineHeight: 14, opacity: 0.85 },
  chip: {
    height: 28,
    maxWidth: "100%",
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    borderRadius: 14,
  },
  removed: { backgroundColor: color.surfaceContainerHigh },
  impact: { backgroundColor: color.secondary },
  chipText: { flexShrink: 1, fontSize: 11, lineHeight: 14 },
  removedText: { fontFamily: font.headlineSemi, color: color.onSurface },
  impactText: { fontFamily: font.headline, color: color.onSecondaryFixed },
});
