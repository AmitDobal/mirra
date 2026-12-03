import { ArrowUp } from "lucide-react-native";
import { StyleSheet, View } from "react-native";

import { COMPLETE } from "@/content/workout-copy";
import { orderTierChanges, placeOf, transitionCopy } from "@/features/exercise/tier-format";
import { TierBadge, TIER_BADGE_PT } from "@/features/strength-ui";
import type { ApiTierChange } from "@/lib/api/strength-exercise";
import { MOTION_CLIPS } from "@/motion/clips.generated";
import { grid, radii, tone } from "@/theme/r5";
import { Card, Txt } from "@/ui/kit";
import { MotionClip } from "@/ui/motion";

/** s64 draws 56 pt hex badges; TierBadge md is 40 pt. */
const BADGE_PT = 56;
const BADGE_SCALE = BADGE_PT / TIER_BADGE_PT.md;
const MAX_BADGES = 3;
const SWEEP = MOTION_CLIPS["tier-sweep"];
/** The clip's outer hex is ~47% of its width: 120 pt makes it frame the 56 pt badge. */
const SWEEP_W = 120;

const Badge = ({ change, sweep }: { readonly change: ApiTierChange; readonly sweep: boolean }) => {
  const place = placeOf(change.to);
  return (
    <View style={styles.cell} accessible accessibilityLabel={`${change.name}, ${transitionCopy(change)}`}>
      <View style={styles.badgeBox}>
        {sweep ? (
          // Plays once behind the first badge; reduced motion shows the poster (MotionClip rule).
          <View pointerEvents="none" style={styles.sweep}>
            <MotionClip
              source={SWEEP.source}
              poster={SWEEP.poster}
              aspect={SWEEP.w / SWEEP.h}
              loop={false}
              bg="surfaceContainerLow"
            />
          </View>
        ) : null}
        <TierBadge tier={place.tier} division={place.division} size="md" pips="none" style={styles.scaled} />
        <View style={styles.up}>
          <ArrowUp size={12} color={tone.onAccent} strokeWidth={3} />
        </View>
      </View>
      <Txt role="bodySm" ink="strong" numberOfLines={1} center>
        {change.name}
      </Txt>
    </View>
  );
};

/** s64 "Tier up" card: up to three badges in a row, `tier-sweep` behind the first; `+N` for more. */
export const TierUpList = ({ changes }: { readonly changes: readonly ApiTierChange[] }) => {
  const rows = orderTierChanges(changes);
  if (rows.length === 0) return null;
  const shown = rows.slice(0, MAX_BADGES);
  const more = rows.length - shown.length;
  return (
    <Card>
      <View style={styles.head}>
        <Txt role="subhead" color={tone.accent}>
          {COMPLETE.tierUp}
        </Txt>
        {more > 0 ? (
          <Txt role="bodySm" ink="muted">
            +{more} more
          </Txt>
        ) : null}
      </View>
      <View style={styles.badges}>
        {shown.map((c, i) => (
          <Badge key={`${c.scope}:${c.refId}`} change={c} sweep={i === 0} />
        ))}
      </View>
    </Card>
  );
};

const styles = StyleSheet.create({
  head: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: grid.x3 },
  badges: { flexDirection: "row", gap: grid.x2 },
  cell: { minWidth: 0, flex: 1, alignItems: "center", gap: grid.x2 },
  // A badge on its own icon: the one allowed absolute element (rule L-1).
  up: {
    position: "absolute",
    top: -grid.x1,
    right: -grid.x1,
    width: grid.x5,
    height: grid.x5,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.pill,
    backgroundColor: tone.accent,
  },
  badgeBox: { width: BADGE_PT, height: BADGE_PT, alignItems: "center", justifyContent: "center" },
  scaled: { transform: [{ scale: BADGE_SCALE }] },
  sweep: {
    position: "absolute",
    width: SWEEP_W,
    left: (BADGE_PT - SWEEP_W) / 2,
    top: (BADGE_PT - (SWEEP_W * SWEEP.h) / SWEEP.w) / 2,
  },
});
