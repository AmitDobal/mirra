import { StyleSheet, View, useWindowDimensions } from "react-native";
import Animated from "react-native-reanimated";

import { strengthCopy } from "@/content/strength";
import { stepOf, TierBadge } from "@/features/strength-ui";
import { useSeenPop } from "@/features/strength-ui/use-seen-pop";
import { grid } from "@/theme/r5";
import { PersonCutout } from "@/features/person/PersonCutout";
import { Button, Card, ProgressFill, Ring, Tag, Txt, cardInk } from "@/ui/kit";
import { DUR } from "@/ui/motion/motion-tokens";
import { InfoButton } from "@/ui/visual/InfoButton";

import type { OverallView } from "./strength-view";

type Props = { readonly view: OverallView; readonly onAddWeight: () => void };

const SEEN_KEY = "mirra.strength_overall_seen";
const ink = cardInk("lime");

/**
 * Strength hero (spec r5-revamp §8 "How strong am I?"): the one lime card. Ranked or part
 * way there = the tier badge in a ring that fills once (the badge pops on a new tier).
 * Nothing logged = the curl cutout and the action in words, never `Unranked` or a dash.
 */
export const OverallCard = ({ view, onAddWeight }: Props) => {
  const { width, height } = useWindowDimensions();
  const art = width < 380 || height < 700 ? 88 : 104;
  const place = view.place;
  const pop = useSeenPop(SEEN_KEY, place ? stepOf(place.tier, place.division) : null);
  const ring = view.kind === "ranked" || view.kind === "locked";
  return (
    <Card tone="lime" size="hero">
      <View style={styles.tags}>
        <Tag tone="ink" label={strengthCopy.overallEyebrow} />
        {view.info ? <InfoButton text={view.info} tone="dark" /> : null}
      </View>
      <View style={styles.body}>
        <View accessible accessibilityRole="text" accessibilityLabel={[strengthCopy.overallEyebrow, view.title, view.line].filter(Boolean).join(". ")} style={styles.copy}>
          <Txt role="title" color={ink.strong} numberOfLines={3}>
            {view.title}
          </Txt>
          {view.line ? (
            <Txt role="subhead" color={ink.muted} numberOfLines={2}>
              {view.line}
            </Txt>
          ) : null}
        </View>
        {ring ? (
          <Ring value={view.pct} target={100} size={art} stroke={8} tone="ink" delayMs={DUR.enter}>
            <Animated.View style={pop}>
              <TierBadge tier={place?.tier ?? null} division={place?.division ?? null} size="md" pt={art - 44} pips="none" />
            </Animated.View>
          </Ring>
        ) : (
          <PersonCutout name="curl" size={art} />
        )}
      </View>
      {ring ? (
        <View style={styles.bar}>
          <ProgressFill value={view.pct} target={100} tone="ink" delayMs={DUR.enter} />
        </View>
      ) : null}
      {view.kind === "bodyweight" ? (
        <View style={styles.bar}>
          <Button variant="ink" size="md" label={strengthCopy.bodyweightCta} onPress={onAddWeight} />
        </View>
      ) : null}
    </Card>
  );
};

const styles = StyleSheet.create({
  tags: { minHeight: 28, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: grid.x2 },
  body: { flexDirection: "row", alignItems: "center", gap: grid.x3, marginTop: grid.x3 },
  copy: { minWidth: 0, flex: 1, gap: grid.x1 },
  bar: { marginTop: grid.x4 },
});
