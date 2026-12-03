import { StyleSheet, View } from "react-native";

import { EXERCISE_DETAIL as T } from "@/content/exercise-detail";
import { TierBadge } from "@/features/strength-ui";
import { grid } from "@/theme/r5";
import { Card, ProgressFill, Txt } from "@/ui/kit";
import { InfoButton } from "@/ui/visual";

import { tierRow } from "./detail-model";
import type { StrengthState } from "./use-exercise-detail";

const ROW = 72;

/** Tier row (72 pt): badge, tier label, what is left to the next tier, one bar. Explanations behind `(i)`. */
export const ExerciseTierCard = ({ strength }: { readonly strength: StrengthState }) => {
  const row = tierRow(strength);
  if (row.kind === "hidden") return null;
  if (row.kind === "loading") {
    return (
      <Card style={styles.card}>
        <View accessible accessibilityLabel={`${T.tierLabel}: loading`} style={styles.loading} />
      </Card>
    );
  }

  const ranked = row.kind === "ranked";
  return (
    <Card style={styles.card}>
      <View style={styles.row}>
        <TierBadge tier={ranked ? row.place.tier : null} division={ranked ? row.place.division : null} size="md" />
        <View style={styles.body}>
          <View style={styles.head}>
            <Txt role="subhead" numberOfLines={1} style={styles.label}>
              {row.label}
            </Txt>
            {ranked ? (
              <Txt role="bodySm" ink="muted" numberOfLines={1}>
                {row.toNext}
              </Txt>
            ) : null}
            {row.info ? <InfoButton text={row.info} accessibilityLabel={T.tierInfoLabel} /> : null}
          </View>
          {/* The bar fills once, after the card has entered (spec §7.3, Exercise detail). */}
          <ProgressFill value={ranked ? row.pct : 0} target={100} height={6} delayMs={260} accessibilityLabel={T.tierLabel} />
        </View>
      </View>
    </Card>
  );
};

const styles = StyleSheet.create({
  card: { minHeight: ROW, justifyContent: "center" },
  loading: { height: ROW - 2 * grid.x4 },
  row: { flexDirection: "row", alignItems: "center", gap: grid.x3 },
  body: { flex: 1, minWidth: 0, gap: grid.x2 },
  head: { flexDirection: "row", alignItems: "center", gap: grid.x2 },
  label: { flex: 1, minWidth: 0 },
});
