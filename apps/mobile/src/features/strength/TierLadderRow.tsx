import { Check } from "lucide-react-native";
import { StyleSheet, View } from "react-native";

import { TIER_LABEL, TierBadge } from "@/features/strength-ui";
import { grid, radii, tone } from "@/theme/r5";
import { Tag, Txt } from "@/ui/kit";

import type { LadderRow } from "./strength-view";

const BADGE = 44;

type Props = { readonly row: LadderRow; readonly first: boolean };

/**
 * One tier on the ladder. Every row is at full strength (dimmed rows read as disabled, audit
 * P-05): tiers you passed carry a check, your tier is the raised row with the lime `You` tag,
 * tiers ahead are plain.
 */
export const TierLadderRow = ({ row, first }: Props) => {
  const current = row.state === "current";
  const spoken =
    row.state === "current" ? `${TIER_LABEL[row.tier]}, ${row.pill}` : row.state === "reached" ? `${TIER_LABEL[row.tier]}, passed` : TIER_LABEL[row.tier];
  return (
    <View
      accessible
      accessibilityRole="text"
      accessibilityLabel={spoken}
      style={[styles.row, current ? styles.current : null, !first && !current ? styles.rule : null]}
    >
      <TierBadge tier={row.tier} size="md" pt={BADGE} pips="none" />
      <Txt role="subhead" ink={row.state === "ahead" ? "body" : "strong"} numberOfLines={1} style={styles.flex}>
        {TIER_LABEL[row.tier]}
      </Txt>
      {row.pill ? <Tag tone="lime" label={row.pill} /> : null}
      {row.state === "reached" ? <Check size={20} color={tone.accent} strokeWidth={3} /> : null}
    </View>
  );
};

const styles = StyleSheet.create({
  row: { minHeight: 64, flexDirection: "row", alignItems: "center", gap: grid.x3, paddingHorizontal: grid.x3 },
  rule: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: tone.hairline },
  current: { borderRadius: radii.thumb, backgroundColor: tone.cardRaised },
  flex: { minWidth: 0, flex: 1 },
});
