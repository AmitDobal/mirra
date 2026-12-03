import { StyleSheet, View } from "react-native";

import { FUEL } from "@/content/fuel";
import { grid, layout, text, tone } from "@/theme/r5";
import { Card, Ring, Txt } from "@/ui/kit";
import { ENTER } from "@/ui/motion/motion-tokens";
import { CountUpText } from "@/ui/visual/CountUpText";

import { macroRing } from "./fuel-model";

type Macro = { readonly logged: number; readonly target: number | null };

type Props = {
  readonly protein: Macro;
  readonly carbs: Macro;
  readonly fat: Macro;
};

type TileProps = {
  readonly label: string;
  readonly macro: Macro;
  readonly ringTone: "lime" | "lilac";
  readonly index: number;
};

const Tile = ({ label, macro, ringTone, index }: TileProps) => {
  const m = macroRing(macro.logged, macro.target);
  return (
    <Card style={styles.tile}>
      <View
        accessible
        accessibilityRole="text"
        accessibilityLabel={`${label}: ${m.value} grams${m.target > 0 ? ` of ${m.target}` : " eaten, no target yet"}`}
        style={styles.stack}
      >
        <Ring value={m.value} target={m.target} size={72} stroke={8} tone={ringTone} delayMs={ENTER.staggerMs * (index + 2)}>
          <CountUpText value={m.value} numberOfLines={1} style={[text.heading, { color: tone.text }]} />
        </Ring>
        <Txt role="label" numberOfLines={1}>
          {label}
        </Txt>
        <Txt role="bodySm" ink="muted" numberOfLines={1} fit>
          {m.line}
        </Txt>
      </View>
    </Card>
  );
};

/** Three macro rings (spec r5 §7.3 Fuel, "ring F"): grams eaten in the ring, the target under it. */
export const MacroTiles = ({ protein, carbs, fat }: Props) => (
  <View style={styles.row}>
    <Tile label={FUEL.protein} macro={protein} ringTone="lime" index={0} />
    <Tile label={FUEL.carbs} macro={carbs} ringTone="lilac" index={1} />
    <Tile label={FUEL.fat} macro={fat} ringTone="lime" index={2} />
  </View>
);

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: layout.gutter },
  tile: { flex: 1, paddingHorizontal: grid.x2 },
  stack: { alignItems: "center", gap: grid.x1 },
});
