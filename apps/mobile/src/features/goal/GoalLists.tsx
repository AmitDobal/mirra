import { Check, Flag, Trophy } from "lucide-react-native";
import { StyleSheet, View } from "react-native";
import Animated from "react-native-reanimated";

import { goalCopy } from "@/content/goal";
import { TierBadge } from "@/features/strength-ui";
import { TIER_IDS, TIER_LABEL, type Division, type TierId } from "@/features/strength-ui/tier-meta";
import { grid, layout, radii, tone } from "@/theme/r5";
import { Card, Ring, Txt } from "@/ui/kit";
import { useCheckPop } from "@/ui/motion/micro";
import { DUR } from "@/ui/motion/motion-tokens";

import type { BadgeV3, RingV3 } from "./goal-v3";

const c = goalCopy.screen;
const MARK = 32;

/** "Bench press Silver I" → silver hexagon, division I (engine labels name the tier). */
const tierOf = (title: string): { tier: TierId | null; division: Division | null } => {
  const tier = TIER_IDS.find((t) => new RegExp(`\\b${TIER_LABEL[t]}\\b`).test(title)) ?? null;
  const div = title.match(/\b(III|II|I)\s*$/)?.[1] as Division | undefined;
  return { tier, division: div ?? null };
};

const Marker = ({ badge }: { readonly badge: BadgeV3 }) => {
  // A reached milestone pops once when it flips to done while the screen is open.
  const pop = useCheckPop(badge.marker === "done");
  if (badge.marker === "strength") {
    const t = tierOf(badge.title);
    return <TierBadge tier={t.tier} division={t.division} size="sm" pips="none" />;
  }
  if (badge.marker === "goal") {
    return (
      <View style={[styles.mark, styles.goal]}>
        <Trophy size={16} color={tone.onAccent} />
      </View>
    );
  }
  if (badge.marker === "done") {
    return (
      <Animated.View style={[styles.mark, styles.done, pop]}>
        <Check size={16} color={tone.accent} strokeWidth={3} />
      </Animated.View>
    );
  }
  return (
    <View style={[styles.mark, styles.open]}>
      <Flag size={14} color={tone.onAccent2} fill={tone.onAccent2} />
    </View>
  );
};

/**
 * Milestones as a list, not a rail: every title gets the full row width and two lines, so
 * nothing is cut (audit P-03 `Strength usually c…`). Date on the right, hairline between rows.
 */
export const MilestoneList = ({ badges }: { readonly badges: readonly BadgeV3[] }) => (
  <View style={styles.group}>
    <Txt role="heading" header>
      {c.milestonesTitle}
    </Txt>
    <Card>
      {badges.map((b, i) => (
        <View
          key={b.id}
          accessible
          accessibilityRole="text"
          accessibilityLabel={[b.title, b.date].filter(Boolean).join(", ")}
          style={[styles.row, i > 0 ? styles.rule : null]}
        >
          <View style={styles.lead}>
            <Marker badge={b} />
          </View>
          <Txt role="subhead" numberOfLines={2} style={styles.flex}>
            {b.title}
          </Txt>
          {b.date ? (
            <Txt role="bodySm" ink="muted" numberOfLines={1}>
              {b.date}
            </Txt>
          ) : null}
        </View>
      ))}
    </Card>
  </View>
);

/** Last 28 days: Sessions / Check-ins / Fuel as `n/m` rings that fill once, 50 ms apart. */
export const AdherenceRings = ({ rings }: { readonly rings: readonly RingV3[] }) =>
  rings.length === 0 ? null : (
    <View style={styles.group}>
      <Txt role="heading" header>
        {goalCopy.v3.ringsTitle}
      </Txt>
      <View style={styles.rings}>
        {rings.map((r, i) => (
          <Card key={r.label} style={styles.ringCard}>
            <View accessible accessibilityRole="text" accessibilityLabel={`${r.label} ${r.value}`} style={styles.ring}>
              <Ring value={r.pct} target={100} size={72} stroke={7} tone={r.tone} delayMs={DUR.enter + i * 50}>
                <Txt role="buttonSm" numberOfLines={1}>
                  {r.value}
                </Txt>
              </Ring>
              <Txt role="label" ink="muted" center numberOfLines={1} fit>
                {r.label}
              </Txt>
            </View>
          </Card>
        ))}
      </View>
    </View>
  );

const styles = StyleSheet.create({
  group: { gap: layout.gutter },
  flex: { minWidth: 0, flex: 1 },
  row: { minHeight: 56, flexDirection: "row", alignItems: "center", gap: grid.x3, paddingVertical: grid.x2 },
  rule: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: tone.hairline },
  lead: { width: 40, alignItems: "center" },
  mark: { width: MARK, height: MARK, alignItems: "center", justifyContent: "center", borderRadius: radii.pill },
  goal: { backgroundColor: tone.accent },
  done: { backgroundColor: tone.cardRaised },
  open: { backgroundColor: tone.accent2 },
  rings: { flexDirection: "row", gap: grid.x2 },
  ringCard: { flex: 1 },
  ring: { alignItems: "center", gap: grid.x2 },
});
