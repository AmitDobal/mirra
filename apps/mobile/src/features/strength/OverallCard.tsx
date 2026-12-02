import { ArrowRight } from "lucide-react-native";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated from "react-native-reanimated";

import { strengthCopy } from "@/content/strength";
import { stepOf, TierBadge } from "@/features/strength-ui";
import { useSeenPop } from "@/features/strength-ui/use-seen-pop";
import { color, font, radius, space, type } from "@/theme/tokens";
import { CapsLabel } from "@/ui/CapsLabel";
import { InfoButton, PressCard, RingStat } from "@/ui/visual";

import type { OverallView } from "./strength-view";

type Props = {
  readonly view: OverallView;
  readonly onOpenLadder: () => void;
  readonly onAddWeight: () => void;
};

const RING = 64;
const SEEN_KEY = "mirra.strength_overall_seen";

/** s58 overall card: badge inside a progress ring, OVERALL / tier / lime line, arrow → ladder. */
export const OverallCard = ({ view, onOpenLadder, onAddWeight }: Props) => {
  const place = view.place;
  const pop = useSeenPop(SEEN_KEY, place ? stepOf(place.tier, place.division) : null);
  return (
    <PressCard
      accessibilityLabel={`${strengthCopy.overallEyebrow} ${view.title}. ${strengthCopy.ladderA11y}`}
      onPress={onOpenLadder}
      style={styles.card}
    >
      <View style={styles.ring}>
        <RingStat pct={view.pct} value="" size={RING} stroke={4} />
        <Animated.View style={[styles.badge, pop]} pointerEvents="none">
          <TierBadge tier={place?.tier ?? null} division={place?.division ?? null} size="md" pips="none" />
        </Animated.View>
      </View>
      <View style={styles.text}>
        <View style={styles.eyebrow}>
          <CapsLabel>{strengthCopy.overallEyebrow}</CapsLabel>
          {view.info ? <InfoButton text={view.info} /> : null}
        </View>
        <Text style={styles.title} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
          {view.title}
        </Text>
        {view.line ? <Text style={styles.line}>{view.line}</Text> : null}
        {view.kind === "bodyweight" ? (
          <Pressable
            accessibilityRole="button"
            onPress={onAddWeight}
            style={({ pressed }) => [styles.cta, pressed && styles.pressed]}
          >
            <Text style={styles.ctaText}>{strengthCopy.bodyweightCta}</Text>
          </Pressable>
        ) : null}
      </View>
      <View style={styles.arrow}>
        <ArrowRight size={18} color={color.onSurfaceVariant} />
      </View>
    </PressCard>
  );
};

const styles = StyleSheet.create({
  card: {
    padding: space.md,
    gap: space.md,
    flexDirection: "row",
    alignItems: "center",
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: color.surfaceContainerHigh,
    backgroundColor: color.surfaceContainerLow,
  },
  ring: { width: RING, height: RING, alignItems: "center", justifyContent: "center" },
  badge: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, alignItems: "center", justifyContent: "center" },
  text: { flex: 1, justifyContent: "center" },
  eyebrow: { flexDirection: "row", alignItems: "center", gap: space.xs },
  title: {
    fontFamily: font.headline,
    fontSize: 24,
    lineHeight: 30,
    letterSpacing: type.headlineLg.tracking * 24,
    color: color.onSurface,
  },
  line: {
    marginTop: 2,
    fontVariant: ["tabular-nums"],
    fontFamily: font.label,
    fontSize: type.labelMd.size,
    lineHeight: type.labelMd.line,
    color: color.primaryFixed,
  },
  cta: {
    alignSelf: "flex-start",
    marginTop: space.sm,
    paddingHorizontal: space.md,
    height: 36,
    justifyContent: "center",
    borderRadius: radius.full,
    backgroundColor: color.primaryFixed,
  },
  pressed: { opacity: 0.85 },
  ctaText: { fontFamily: font.bodySemi, fontSize: 14, lineHeight: 20, color: color.onPrimaryFixed },
  arrow: {
    width: 36,
    height: 36,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: color.surfaceContainer,
  },
});
