import { Camera } from "lucide-react-native";
import { StyleSheet, Text, View, useWindowDimensions } from "react-native";

import { FUEL } from "@/content/fuel";
import { grid, text } from "@/theme/r5";
import { Button, Card, Cutout, ProgressFill, Tag, Txt, buttonInk, cardInk } from "@/ui/kit";
import { useCountUp } from "@/ui/motion/micro";
import { ENTER } from "@/ui/motion/motion-tokens";
import { InfoButton } from "@/ui/visual/InfoButton";

import { heroLabels, type HeroView } from "./fuel-model";

type Props = {
  readonly hero: HeroView;
  readonly onSnap: () => void;
  readonly onLog: () => void;
};

const ink = cardInk("lime");
const fmt = (n: number) => Math.round(n).toLocaleString("en-US");

/**
 * Fuel hero (spec r5-revamp §8 Fuel): the one lime card. Tag, the number left (counts from
 * the old value when a meal is saved), bowl cutout, a bar for the day, then the two actions
 * on their own row. No target yet = the number eaten and a line that says so.
 */
export const FuelHero = ({ hero, onSnap, onLog }: Props) => {
  const { width, height } = useWindowDimensions();
  const small = width < 380 || height < 700;
  const shown = useCountUp(hero.value);
  const labels = heroLabels(hero);
  return (
    <Card tone="lime" size="hero">
      <View style={styles.top}>
        <Tag tone="ink" label={labels.tag} />
        <InfoButton tone="dark" accessibilityLabel="How this number is set" text={FUEL.info} />
      </View>
      <View style={styles.body}>
        <View accessible accessibilityRole="text" accessibilityLabel={labels.spoken} style={styles.copy}>
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.6}
            maxFontSizeMultiplier={1.3}
            style={[small ? text.metricLg : text.metricXl, { color: ink.strong }]}
          >
            {hero.over ? "+" : ""}
            {fmt(shown)}
          </Text>
          <Txt role="subhead" color={ink.muted} numberOfLines={1} fit>
            {labels.line}
          </Txt>
        </View>
        <Cutout name="bowl" size={small ? 88 : 112} />
      </View>
      {hero.sub === null ? null : (
        <View style={styles.bar}>
          <ProgressFill
            value={hero.ring}
            target={100}
            tone="ink"
            delayMs={ENTER.staggerMs * 2}
            accessibilityLabel={`${hero.ringLabel} of today's calories eaten`}
          />
        </View>
      )}
      <View style={styles.actions}>
        <Button
          variant="ink"
          size="md"
          label={FUEL.snapMeal}
          accessibilityLabel="Snap a meal photo"
          icon={<Camera size={16} color={buttonInk("ink")} />}
          iconLeading
          onPress={onSnap}
          style={styles.grow}
        />
        <Button variant="inkSoft" size="md" label={FUEL.log} accessibilityLabel="Log a meal" onPress={onLog} style={styles.log} />
      </View>
    </Card>
  );
};

const styles = StyleSheet.create({
  top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  body: { flexDirection: "row", alignItems: "center", gap: grid.x3, marginTop: grid.x3 },
  copy: { minWidth: 0, flex: 1, gap: grid.x1 },
  bar: { marginTop: grid.x3 },
  actions: { flexDirection: "row", gap: grid.x2, marginTop: grid.x4 },
  grow: { flex: 1, alignSelf: "auto" },
  log: { alignSelf: "auto", minWidth: 96 },
});
