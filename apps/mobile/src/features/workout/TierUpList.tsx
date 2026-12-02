import { ArrowUp } from "lucide-react-native";
import { StyleSheet, Text, View } from "react-native";

import { COMPLETE } from "@/content/workout-copy";
import { orderTierChanges, placeOf, transitionCopy } from "@/features/exercise/tier-format";
import { TierBadge, TIER_BADGE_PT } from "@/features/strength-ui";
import type { ApiTierChange } from "@/lib/api/strength-exercise";
import { MOTION_CLIPS } from "@/motion/clips.generated";
import { color } from "@/theme/tokens";
import { sx } from "@/theme/sx";
import { CapsLabel } from "@/ui/CapsLabel";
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
        <View style={sx("absolute -right-1 -top-1 h-5 w-5 items-center justify-center rounded-full bg-primary-fixed")}>
          <ArrowUp size={12} color={color.onPrimaryFixed} strokeWidth={3} />
        </View>
      </View>
      <Text numberOfLines={1} style={sx("mt-2 font-label text-label-md text-on-surface")}>
        {change.name}
      </Text>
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
    <View style={sx("rounded-md border border-primary-fixed bg-surface-container-low p-4")}>
      <View style={sx("mb-3 flex-row items-center justify-between")}>
        <CapsLabel tone="lime">{COMPLETE.tierUp}</CapsLabel>
        {more > 0 ? <Text style={sx("font-label text-label-md text-on-surface-variant")}>+{more}</Text> : null}
      </View>
      <View style={sx("flex-row")}>
        {shown.map((c, i) => (
          <Badge key={`${c.scope}:${c.refId}`} change={c} sweep={i === 0} />
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  cell: { flex: 1, alignItems: "center" },
  badgeBox: { width: BADGE_PT, height: BADGE_PT, alignItems: "center", justifyContent: "center" },
  scaled: { transform: [{ scale: BADGE_SCALE }] },
  sweep: {
    position: "absolute",
    width: SWEEP_W,
    left: (BADGE_PT - SWEEP_W) / 2,
    top: (BADGE_PT - (SWEEP_W * SWEEP.h) / SWEEP.w) / 2,
  },
});
