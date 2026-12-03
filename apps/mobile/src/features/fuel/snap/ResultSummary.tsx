import { Image, StyleSheet, View } from "react-native";

import { RESULT } from "@/content/meal-snap";
import { grid, layout, radii, text, tone } from "@/theme/r5";
import { Ring, StatTile, Tag, Txt } from "@/ui/kit";
import { ENTER } from "@/ui/motion/motion-tokens";
import { CountUpText } from "@/ui/visual/CountUpText";

import { dayPct, type ConfidenceLevel } from "./result-model";
import { macroShares, type Macros } from "./snap-model";

type Props = {
  readonly photoUri: string | null;
  readonly name: string;
  readonly level: ConfidenceLevel;
  readonly totals: Macros & { readonly kcal: number };
  readonly targetKcal: number;
};

/**
 * Top of the meal result (audit F-04): the user's photo in a plain dark frame with nothing
 * on top of it, then the name, how sure the estimate is, the kcal (counts up, and again from
 * the old value when a portion is edited), the share of the day, and three macro tiles.
 */
export const ResultSummary = ({ photoUri, name, level, totals, targetKcal }: Props) => {
  const pct = dayPct(totals.kcal, targetKcal);
  const share = macroShares(totals);
  return (
    <View style={styles.stack}>
      {photoUri ? (
        <Image
          source={{ uri: photoUri }}
          resizeMode="cover"
          accessibilityIgnoresInvertColors
          accessibilityLabel={`Photo of ${name}`}
          style={styles.photo}
        />
      ) : null}
      <View style={styles.head}>
        <Txt role="title" header numberOfLines={2} style={styles.flex}>
          {name}
        </Txt>
        <View accessible accessibilityLabel={`Confidence: ${level.label}`}>
          <Tag tone={level.guess ? "lilac" : "neutral"} label={level.label} />
        </View>
      </View>
      <View style={styles.energy}>
        <View accessible accessibilityRole="text" accessibilityLabel={`${totals.kcal} kilocalories`} style={styles.big}>
          <CountUpText value={totals.kcal} numberOfLines={1} style={[text.metricXl, { color: tone.text }]} />
          <Txt role="subhead" ink="muted">
            kcal
          </Txt>
        </View>
        {pct === null ? null : (
          <View style={styles.day}>
            <Ring value={pct} target={100} size={64} stroke={6} delayMs={ENTER.staggerMs * 2} accessibilityLabel={`${pct}% of your day`}>
              <Txt role="buttonSm" ink="strong">{`${pct}%`}</Txt>
            </Ring>
            <Txt role="label">{RESULT.ofDay}</Txt>
          </View>
        )}
      </View>
      <View style={styles.tiles}>
        <StatTile label={RESULT.protein} value={Math.round(totals.proteinG)} unit="g" progress={share.p / 100} />
        <StatTile label={RESULT.carbs} value={Math.round(totals.carbsG)} unit="g" progress={share.c / 100} />
        <StatTile label={RESULT.fat} value={Math.round(totals.fatG)} unit="g" progress={share.f / 100} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  stack: { gap: grid.x4 },
  flex: { minWidth: 0, flex: 1 },
  photo: { width: "100%", height: 200, borderRadius: radii.thumb, backgroundColor: tone.card },
  head: { flexDirection: "row", alignItems: "flex-start", gap: grid.x3 },
  energy: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: grid.x3 },
  big: { flexDirection: "row", alignItems: "baseline", gap: grid.x2, flexShrink: 1 },
  day: { alignItems: "center", gap: grid.x1 },
  tiles: { flexDirection: "row", gap: layout.gutter },
});
