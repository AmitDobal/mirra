import { memo } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Animated from "react-native-reanimated";

import { CHECKIN } from "@/content/checkin";
import { haptics } from "@/lib/haptics";
import { grid, layout, radii, tone } from "@/theme/r5";
import { Chip, Enter, Txt } from "@/ui/kit";
import { useSelectSpring } from "@/ui/motion";

import { BatteryIcon } from "./checkin-icons";
import {
  BODY_AREAS,
  ENERGY_LEVELS,
  SLEEPS,
  SORENESS_LEVELS,
  type BodyArea,
  type Energy,
  type Sleep,
  type Soreness,
} from "./checkin-logic";

const EnergyTile = memo(({ n, on, onPick }: { n: Energy; on: boolean; onPick: (n: Energy) => void }) => {
  const spring = useSelectSpring(on);
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={CHECKIN.energyA11y(n)}
      accessibilityState={{ selected: on }}
      onPress={() => {
        haptics.select();
        onPick(n);
      }}
      style={styles.flex}
    >
      <Animated.View style={[styles.energy, on ? styles.energyOn : null, spring]}>
        <BatteryIcon level={n} color={on ? tone.onAccent : tone.textMuted} />
      </Animated.View>
    </Pressable>
  );
});
EnergyTile.displayName = "EnergyTile";

/** Energy: five battery tiles with the two ends named (audit C-02: icons alone said nothing). */
export const EnergyTiles = memo(({ value, onChange }: { value: Energy; onChange: (e: Energy) => void }) => (
  <View style={styles.stack}>
    <View style={styles.row} accessibilityRole="radiogroup" accessibilityLabel={CHECKIN.energy}>
      {ENERGY_LEVELS.map((n) => (
        <EnergyTile key={n} n={n} on={n === value} onPick={onChange} />
      ))}
    </View>
    <View style={styles.ends}>
      <Txt role="bodySm" ink="muted">
        {CHECKIN.energyLow}
      </Txt>
      <Txt role="bodySm" ink="muted">
        {CHECKIN.energyHigh}
      </Txt>
    </View>
  </View>
));
EnergyTiles.displayName = "EnergyTiles";

/** Sleep: three words, one pick. */
export const SleepTiles = memo(({ value, onChange }: { value: Sleep; onChange: (s: Sleep) => void }) => (
  <View style={styles.wrap} accessibilityRole="radiogroup" accessibilityLabel={CHECKIN.sleep}>
    {SLEEPS.map((id) => (
      <Chip key={id} label={CHECKIN.sleepOptions[id]} selected={id === value} onPress={() => onChange(id)} />
    ))}
  </View>
));
SleepTiles.displayName = "SleepTiles";

/** Sore: None / Some / Very. */
export const SoreChips = memo(({ value, onChange }: { value: Soreness; onChange: (s: Soreness) => void }) => (
  <View style={styles.wrap} accessibilityRole="radiogroup" accessibilityLabel={CHECKIN.sore}>
    {SORENESS_LEVELS.map((id) => (
      <Chip key={id} label={CHECKIN.soreOptions[id]} selected={id === value} onPress={() => onChange(id)} />
    ))}
  </View>
));
SoreChips.displayName = "SoreChips";

type AreaProps = {
  readonly selected: readonly BodyArea[];
  readonly onToggle: (a: BodyArea) => void;
};

/**
 * Where it is sore. Only rendered once the user says they are sore, so it never sits on
 * the screen looking disabled (audit C-02). It rises in when it appears.
 */
export const AreaChips = memo(({ selected, onToggle }: AreaProps) => (
  <Enter style={styles.wrap}>
    {BODY_AREAS.map((a) => (
      <Chip
        key={a}
        label={CHECKIN.areas[a]}
        selected={selected.includes(a)}
        onPress={() => onToggle(a)}
        accessibilityLabel={CHECKIN.areas[a]}
      />
    ))}
  </Enter>
));
AreaChips.displayName = "AreaChips";

const styles = StyleSheet.create({
  flex: { flex: 1 },
  stack: { gap: grid.x1 },
  row: { flexDirection: "row", gap: grid.x2 },
  ends: { flexDirection: "row", justifyContent: "space-between" },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: grid.x2 },
  energy: {
    height: layout.cta,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.thumb,
    backgroundColor: tone.cardRaised,
  },
  energyOn: { backgroundColor: tone.accent },
});
