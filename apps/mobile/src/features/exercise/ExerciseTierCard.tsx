import { StyleSheet, Text, View } from "react-native";

import { EXERCISE_DETAIL as T } from "@/content/exercise-detail";
import { TierBadge } from "@/features/strength-ui";
import { color, font, radius, space, type } from "@/theme/tokens";
import { InfoButton } from "@/ui/visual";

import { tierRow } from "./detail-model";
import type { StrengthState } from "./use-exercise-detail";

/** s62 tier row (72 pt): badge, tier label, `→ next` and one thin bar. Explanations behind `(i)`. */
export const ExerciseTierCard = ({ strength }: { readonly strength: StrengthState }) => {
  const row = tierRow(strength);
  if (row.kind === "hidden") return null;
  if (row.kind === "loading") {
    return <View style={styles.card} accessibilityLabel={`${T.tierLabel}: loading`} />;
  }

  const ranked = row.kind === "ranked";
  const pct = ranked ? row.pct : 0;
  return (
    <View style={styles.card}>
      <TierBadge tier={ranked ? row.place.tier : null} division={ranked ? row.place.division : null} size="md" />
      <View style={styles.body}>
        <View style={styles.head}>
          <Text style={styles.label} numberOfLines={1}>
            {row.label}
          </Text>
          <View style={styles.right}>
            {ranked ? (
              <Text style={styles.toNext} numberOfLines={1}>
                {row.toNext}
              </Text>
            ) : null}
            {row.info ? <InfoButton text={row.info} accessibilityLabel={T.tierInfoLabel} /> : null}
          </View>
        </View>
        <View
          style={styles.track}
          accessibilityRole="progressbar"
          accessibilityLabel={T.tierLabel}
          accessibilityValue={{ min: 0, max: 100, now: pct }}
        >
          <View style={[styles.fill, { width: `${pct}%` }]} />
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    height: 72,
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingHorizontal: space.lg,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: color.surfaceContainerHigh,
    backgroundColor: color.surfaceContainerLow,
  },
  body: { flex: 1, minWidth: 0, gap: 6 },
  head: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: space.sm },
  label: {
    flexShrink: 1,
    fontFamily: font.label,
    fontSize: type.labelLg.size,
    lineHeight: type.labelLg.line,
    letterSpacing: type.labelLg.tracking * type.labelLg.size,
    color: color.onSurface,
  },
  right: { flexDirection: "row", alignItems: "center", gap: space.sm },
  toNext: {
    fontFamily: font.label,
    fontSize: type.labelMd.size,
    lineHeight: type.labelMd.line,
    letterSpacing: type.labelMd.tracking * type.labelMd.size,
    color: color.onSurfaceVariant,
  },
  track: { height: 6, borderRadius: radius.full, overflow: "hidden", backgroundColor: color.surfaceVariant },
  fill: { height: 6, borderRadius: radius.full, backgroundColor: color.primaryFixed },
});
