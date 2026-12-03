import { useIsFocused } from "expo-router";
import { StyleSheet, Text, View, useWindowDimensions } from "react-native";

import { goalCopy } from "@/content/goal";
import { grid, text } from "@/theme/r5";
import { PersonCutout } from "@/features/person/PersonCutout";
import { Card, ProgressFill, Tag, Txt, Volt, cardInk } from "@/ui/kit";
import { useCountUp } from "@/ui/motion/micro";
import { DUR } from "@/ui/motion/motion-tokens";

import type { GoalHeroV3 } from "./goal-v3";
import type { GoalView } from "./goal-view";

const c = goalCopy.v3;
const ink = cardInk("lime");

const Days = ({ days }: { readonly days: number }) => {
  const shown = useCountUp(days);
  return (
    <View style={styles.number}>
      <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6} maxFontSizeMultiplier={1.3} style={[text.metricXl, { color: ink.strong }]}>
        {shown}
      </Text>
      <Txt role="subhead" color={ink.muted}>
        {c.daysLeft(days)}
      </Txt>
    </View>
  );
};

const spoken = (hero: GoalHeroV3, status: string): string => {
  const head = hero.days === null ? hero.title : hero.days === 0 ? c.today : `${hero.days} ${c.daysLeft(hero.days)}, around ${hero.title}`;
  return [hero.chip, head, hero.sub, hero.pct === null ? null : c.there(hero.pct), status].filter(Boolean).join(". ");
};

type Props = { readonly hero: GoalHeroV3; readonly status: GoalView["status"] };

/**
 * Goal hero (spec r5-revamp §8 "When do I get there?"): the one lime card. Days left counts
 * up, the date and its range sit under it (honest copy: "around", range beside the date),
 * and the bar shows the share of the way there. Goal reached = Volt celebrates in place of
 * the runner. No date (no goal weight) = the headline in words, never a dash.
 */
export const GoalHero = ({ hero, status }: Props) => {
  const focused = useIsFocused();
  const { width, height } = useWindowDimensions();
  const art = width < 380 || height < 700 ? 88 : 112;
  const done = hero.pct === 100;
  return (
    <Card tone="lime" size="hero">
      <View accessible accessibilityRole="text" accessibilityLabel={spoken(hero, status.label)}>
        <View style={styles.tags}>
          {hero.chip ? <Tag tone="ink" label={hero.chip} /> : null}
          <Tag tone="ink" label={done ? c.hit : status.label} />
        </View>
        <View style={styles.body}>
          <View style={styles.copy}>
            {hero.days === null ? (
              <Txt role="title" color={ink.strong} numberOfLines={3}>
                {hero.title}
              </Txt>
            ) : hero.days === 0 ? (
              <Txt role="title" color={ink.strong} numberOfLines={2}>
                {c.today}
              </Txt>
            ) : (
              <Days days={hero.days} />
            )}
            {hero.days !== null ? (
              <Txt role="subhead" color={ink.strong} numberOfLines={1}>
                {goalCopy.screen.around(hero.title)}
              </Txt>
            ) : null}
            {hero.sub ? (
              <Txt role="bodySm" color={ink.muted} numberOfLines={hero.days === null ? 4 : 1}>
                {hero.sub}
              </Txt>
            ) : null}
          </View>
          {done ? <Volt pose="celebrate" size={art} bump={1} paused={!focused} /> : <PersonCutout name="run" size={art} />}
        </View>
      </View>
      {hero.pct !== null ? (
        <View style={styles.bar}>
          <ProgressFill value={hero.pct} target={100} tone="ink" delayMs={DUR.enter} accessibilityLabel={c.there(hero.pct)} />
          <Txt role="bodySm" color={ink.muted}>
            {c.there(hero.pct)}
          </Txt>
        </View>
      ) : null}
    </Card>
  );
};

const styles = StyleSheet.create({
  tags: { flexDirection: "row", flexWrap: "wrap", gap: grid.x2 },
  body: { flexDirection: "row", alignItems: "center", gap: grid.x3, marginTop: grid.x3 },
  copy: { minWidth: 0, flex: 1, gap: grid.x1 },
  number: { flexDirection: "row", alignItems: "baseline", gap: grid.x2 },
  bar: { marginTop: grid.x4, gap: grid.x2 },
});
