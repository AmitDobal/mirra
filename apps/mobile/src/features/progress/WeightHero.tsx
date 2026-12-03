import { useCallback, useEffect, useState } from "react";
import { StyleSheet, Text, View, useWindowDimensions } from "react-native";

import { PROGRESS } from "@/content/progress";
import { useLoadUnit } from "@/features/workout/use-load-units";
import { grid, text } from "@/theme/r5";
import { PersonCutout } from "@/features/person/PersonCutout";
import { Button, Card, Tag, Txt, cardInk } from "@/ui/kit";
import { useCountUp } from "@/ui/motion/micro";

import { LogWeightSheet } from "./LogWeightSheet";
import { scaledText, weightHero, type WeightHeroView } from "./progress-model";
import { TrendLine } from "./TrendLine";
import { useWeightStore } from "./weight-store";

const ink = cardInk("lilac");

const spoken = (v: WeightHeroView): string => {
  if (v.kind === "empty") return PROGRESS.firstWeight;
  const n = scaledText(v.scaled, v.scale);
  if (v.kind === "single") return `Weight ${n} ${v.unit}. ${PROGRESS.oneWeight}`;
  const dir = v.sign === "−" ? "down" : v.sign === "+" ? "up" : "no change,";
  return `Weight ${dir} ${n} ${v.unit}. Now ${v.now} ${v.unit}`;
};

const BigNumber = ({ view }: { readonly view: Exclude<WeightHeroView, { kind: "empty" }> }) => {
  const shown = useCountUp(view.scaled);
  return (
    <View style={styles.number}>
      <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6} maxFontSizeMultiplier={1.3} style={[text.metricXl, { color: ink.strong }]}>
        {view.kind === "change" ? view.sign : ""}
        {scaledText(shown, view.scale)}
      </Text>
      <Txt role="subhead" color={ink.muted}>
        {view.unit}
      </Txt>
    </View>
  );
};

/**
 * Progress hero (spec r5-revamp §8): "Am I changing?" on the one lilac data card. The number
 * is the weight change since the first weigh-in (counts from the old value after a log), the
 * trend line draws once and redraws on a new weigh-in, and `Log weight` is the one action.
 * No weigh-in yet = the action in words, never a dash (audit P-01).
 */
export const WeightHero = () => {
  const entries = useWeightStore((s) => s.entries);
  const logging = useWeightStore((s) => s.logging);
  const hydrate = useWeightStore((s) => s.hydrate);
  const logWeight = useWeightStore((s) => s.logWeight);
  const unit = useLoadUnit();
  const { width, height } = useWindowDimensions();
  const small = width < 380 || height < 700;
  const [open, setOpen] = useState(false);

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  const handleSubmit = useCallback(
    async (kg: number) => {
      if (await logWeight(kg)) setOpen(false);
    },
    [logWeight],
  );

  const view = weightHero(entries, unit);
  return (
    <Card tone="lilac" size="hero">
      <Tag tone="ink" label={view.kind === "change" ? PROGRESS.weightChange : PROGRESS.weight} />
      <View style={styles.body}>
        <View accessible accessibilityRole="text" accessibilityLabel={spoken(view)} style={styles.copy}>
          {view.kind === "empty" ? (
            <Txt role="title" color={ink.strong} numberOfLines={2}>
              {PROGRESS.firstWeight}
            </Txt>
          ) : view.kind === "change" && view.scaled === 0 ? (
            // Same weight as the first weigh-in: say it, a lone 0 reads as missing data.
            <Txt role="title" color={ink.strong} numberOfLines={1}>
              No change
            </Txt>
          ) : (
            <BigNumber view={view} />
          )}
          <Txt role="bodySm" color={ink.muted} numberOfLines={2}>
            {view.kind === "empty"
              ? PROGRESS.firstWeightSub
              : view.kind === "single"
                ? PROGRESS.oneWeight
                : `Now ${view.now} ${view.unit} · ${entries.length} weigh-ins`}
          </Txt>
        </View>
        <PersonCutout name="run" size={small ? 88 : 112} />
      </View>
      {view.kind === "change" ? (
        <View style={styles.trend}>
          <TrendLine values={view.series} stroke={ink.strong} />
        </View>
      ) : null}
      <View style={styles.actions}>
        <Button variant="ink" size="md" label={PROGRESS.logWeight} onPress={() => setOpen(true)} />
      </View>
      <LogWeightSheet
        visible={open}
        saving={logging}
        initialKg={entries[0]?.kg ?? null}
        onClose={() => setOpen(false)}
        onSubmit={(kg) => void handleSubmit(kg)}
      />
    </Card>
  );
};

const styles = StyleSheet.create({
  body: { flexDirection: "row", alignItems: "center", gap: grid.x3, marginTop: grid.x3 },
  copy: { minWidth: 0, flex: 1, gap: grid.x1 },
  number: { flexDirection: "row", alignItems: "baseline", gap: grid.x2 },
  trend: { marginTop: grid.x3 },
  actions: { marginTop: grid.x4 },
});
