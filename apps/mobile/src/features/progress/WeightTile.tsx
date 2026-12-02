import { useCallback, useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated from "react-native-reanimated";

import { PROGRESS } from "@/content/progress";
import { useLoadUnit } from "@/features/workout/use-load-units";
import { sx } from "@/theme/sx";
import { color, font, type } from "@/theme/tokens";
import { CapsLabel } from "@/ui/CapsLabel";
import { useDigitRoll } from "@/ui/motion/micro";
import { PressCard } from "@/ui/visual/PressCard";

import { LogWeightSheet } from "./LogWeightSheet";
import { MiniSpark } from "./MiniSpark";
import { weightTile } from "./progress-model";
import { useWeightStore } from "./weight-store";

/** s55 Weight tile: caps label + lavender delta chip, number + unit + sparkline, lime `+ Log`. */
export const WeightTile = () => {
  const entries = useWeightStore((s) => s.entries);
  const logging = useWeightStore((s) => s.logging);
  const hydrate = useWeightStore((s) => s.hydrate);
  const logWeight = useWeightStore((s) => s.logWeight);
  const unit = useLoadUnit();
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

  const t = weightTile(entries, unit);
  const roll = useDigitRoll(t.value ?? "");
  const a11y = t.value ? `${PROGRESS.weight} ${t.value} ${t.unit}${t.delta ? `, ${t.delta}` : ""}` : PROGRESS.weight;

  return (
    <View style={sx("min-h-[130px] flex-1 justify-between gap-space-sm rounded-md border border-surface-container-high bg-surface-container-low p-space-md")}>
      <View accessible accessibilityLabel={a11y} style={sx("flex-row items-center justify-between")}>
        <CapsLabel style={sx("text-outline")}>{PROGRESS.weight}</CapsLabel>
        {t.delta ? (
          <View style={sx("rounded-full bg-secondary px-2 py-[2px]")}>
            <Text style={styles.chip}>{t.delta}</Text>
          </View>
        ) : null}
      </View>
      <View style={sx("flex-row items-end justify-between gap-1")}>
        <Animated.View style={[sx("min-w-0 flex-row items-baseline gap-1"), roll]}>
          <Text style={styles.number} numberOfLines={1} adjustsFontSizeToFit>
            {t.value ?? "—"}
          </Text>
          <Text style={sx("font-body text-body-sm text-on-surface-variant")}>{t.unit}</Text>
        </Animated.View>
        <MiniSpark values={t.series} />
      </View>
      <PressCard
        accessibilityLabel={PROGRESS.logWeight}
        onPress={() => setOpen(true)}
        outerStyle={sx("self-start")}
        style={sx("rounded-full bg-primary-fixed px-3 py-1")}
      >
        <CapsLabel tone="dark">{`+ ${PROGRESS.log}`}</CapsLabel>
      </PressCard>
      <LogWeightSheet
        visible={open}
        saving={logging}
        initialKg={entries[0]?.kg ?? null}
        onClose={() => setOpen(false)}
        onSubmit={(kg) => void handleSubmit(kg)}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  chip: { fontFamily: font.labelBold, fontSize: type.labelCaps.size, lineHeight: type.labelCaps.line, color: color.onSecondaryFixed },
  /** Stitch `text-[34px] leading-tight` display metric. */
  number: { fontFamily: font.display, fontSize: 34, lineHeight: 40, letterSpacing: -0.68, color: color.onSurface, flexShrink: 1 },
});
