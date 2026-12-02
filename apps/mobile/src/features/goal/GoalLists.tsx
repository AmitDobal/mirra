import { Check, Flag, Scale, Trophy } from "lucide-react-native";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { goalCopy } from "@/content/goal";
import { PhotoScrim } from "@/features/fuel/snap/PhotoScrim";
import { TierBadge } from "@/features/strength-ui";
import { TIER_IDS, TIER_LABEL, type Division, type TierId } from "@/features/strength-ui/tier-meta";
import { sx } from "@/theme/sx";
import { color, space } from "@/theme/tokens";
import { CapsLabel } from "@/ui/CapsLabel";
import { LimeCta } from "@/ui/LimeCta";
import { RingStat } from "@/ui/visual/RingStat";

import type { BadgeV3, RingV3 } from "./goal-v3";

const c = goalCopy.screen;

/** "Bench press Silver I" → silver hexagon, division I (engine labels name the tier). */
const tierOf = (title: string): { tier: TierId | null; division: Division | null } => {
  const tier = TIER_IDS.find((t) => new RegExp(`\\b${TIER_LABEL[t]}\\b`).test(title)) ?? null;
  const div = title.match(/\b(III|II|I)\s*$/)?.[1] as Division | undefined;
  return { tier, division: div ?? null };
};

const Marker = ({ badge }: { readonly badge: BadgeV3 }) => {
  if (badge.marker === "strength") {
    const t = tierOf(badge.title);
    return <TierBadge tier={t.tier} division={t.division} size="sm" />;
  }
  if (badge.marker === "goal") {
    return (
      <View style={sx("h-7 w-7 items-center justify-center rounded-full bg-primary-fixed")}>
        <Trophy size={16} color={color.onPrimaryFixed} />
      </View>
    );
  }
  if (badge.marker === "done") {
    return (
      <View style={sx("h-7 w-7 items-center justify-center rounded-full bg-surface-container-high")}>
        <Check size={16} color={color.primaryFixed} strokeWidth={3} />
      </View>
    );
  }
  return (
    <View style={sx("h-7 w-7 items-center justify-center rounded-full bg-secondary")}>
      <Flag size={14} color={color.onSecondaryFixed} fill={color.onSecondaryFixed} />
    </View>
  );
};

/** s57 milestone badge rail: 120×104 cards, icon, short title (weight when there is one), date. */
export const MilestoneRail = ({ badges }: { readonly badges: readonly BadgeV3[] }) => (
  <View style={sx("gap-3")}>
    <Text accessibilityRole="header" style={sx("font-headline-semi text-headline-md text-on-surface")}>
      {c.milestonesTitle}
    </Text>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.rail}>
      {badges.map((b) => (
        <View
          key={b.id}
          accessible
          accessibilityLabel={[b.title, b.date].filter(Boolean).join(", ")}
          style={sx("h-[104px] w-[120px] justify-between rounded-md border border-surface-container-high bg-surface-container-low p-3")}
        >
          <Marker badge={b} />
          <View>
            <Text
              numberOfLines={2}
              style={sx(`font-headline text-headline-sm ${b.marker === "goal" ? "text-primary-fixed" : "text-on-surface"}`)}
            >
              {b.title}
            </Text>
            {b.date ? <Text style={sx("font-body text-body-sm text-on-surface-variant")}>{b.date}</Text> : null}
          </View>
        </View>
      ))}
    </ScrollView>
  </View>
);

/** s57 adherence rings: Sessions / Check-ins / Fuel as n/m, filling once on mount. */
export const AdherenceRings = ({ rings }: { readonly rings: readonly RingV3[] }) =>
  rings.length === 0 ? null : (
    <View style={sx("gap-3")}>
      <Text accessibilityRole="header" style={sx("font-headline-semi text-headline-md text-on-surface")}>
        {goalCopy.v3.ringsTitle}
      </Text>
      <View style={sx("flex-row gap-[10px]")}>
        {rings.map((r) => (
          <View
            key={r.label}
            accessible
            accessibilityLabel={`${r.label} ${r.value}`}
            style={sx("flex-1 items-center gap-[10px] rounded-md border border-surface-container-high bg-surface-container-low p-[14px]")}
          >
            <RingStat pct={r.pct} value={r.value} size={64} stroke={5} tone={r.tone} />
            <CapsLabel>{r.label}</CapsLabel>
          </View>
        ))}
      </View>
    </View>
  );

/** Room the scroll content leaves for the sticky footer. */
export const FOOTER_SPACE = 132;

/** s57 sticky footer: lime `Log weight` (scale icon) + `Estimate. Not medical advice.` over a scrim. */
export const GoalFooter = ({ onLogWeight }: { readonly onLogWeight: () => void }) => {
  const insets = useSafeAreaInsets();
  return (
    <View pointerEvents="box-none" style={[styles.footer, { paddingBottom: insets.bottom + space.sm }]}>
      <View pointerEvents="none" style={styles.scrim}>
        <PhotoScrim variant="hero" />
      </View>
      <LimeCta label={c.logWeight} onPress={onLogWeight} iconLeading icon={<Scale size={20} color={color.onPrimaryFixed} />} style={sx("h-14")} />
      <Text style={sx("mt-space-sm text-center font-body text-body-sm text-on-surface-variant")}>{goalCopy.v3.disclaimer}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  bleed: { marginHorizontal: -space.margin },
  rail: { paddingHorizontal: space.margin, gap: 10 },
  footer: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: space.margin,
    paddingTop: space.md,
    backgroundColor: color.surface,
  },
  scrim: { position: "absolute", left: 0, right: 0, top: -32, height: 32 },
});
