import { Droplet } from "lucide-react-native";
import { StyleSheet, Text, View } from "react-native";
import Animated from "react-native-reanimated";

import { sx } from "@/theme/sx";
import { color } from "@/theme/tokens";
import { useDigitRoll } from "@/ui/motion/micro";
import { PressCard } from "@/ui/visual/PressCard";

import { GLASS_LONG_ML, GLASS_ML, waterView } from "./fuel-model";

const PIP = 6;

type Props = {
  readonly loggedMl: number;
  readonly targetMl: number;
  readonly onAdd: (ml: number) => void;
};

/** S50 water action row: lavender drop, litres (digit roll), one pip per glass, `+250` (long-press +500). */
export const WaterRow = ({ loggedMl, targetMl, onAdd }: Props) => {
  const view = waterView(loggedMl, targetMl);
  const roll = useDigitRoll(loggedMl);
  return (
    <PressCard
      accessibilityLabel={`Water ${view.label}. Tap adds 250 millilitres, long press adds 500.`}
      onPress={() => onAdd(GLASS_ML)}
      onLongPress={() => onAdd(GLASS_LONG_ML)}
      outerStyle={sx("mb-space-md")}
      style={sx("h-[72px] flex-row items-center gap-3 rounded-[24px] border border-surface-container-high bg-surface-container-low px-4")}
    >
      <View style={sx("h-12 w-12 items-center justify-center rounded-full bg-surface-container-high")}>
        <Droplet size={24} color={color.secondary} />
      </View>
      <View style={sx("min-w-0 flex-1")}>
        <Animated.View style={roll}>
          <Text style={sx("font-headline text-headline-sm text-on-surface")} numberOfLines={1}>
            {view.label}
          </Text>
        </Animated.View>
        <View style={styles.pips} accessibilityLabel={`${view.done} of ${view.total} glasses`}>
          {Array.from({ length: view.total }, (_, i) => (
            <View key={i} style={[styles.pip, i < view.done ? styles.on : styles.off]} />
          ))}
        </View>
      </View>
      <View style={sx("rounded-full bg-primary-fixed px-3 py-1.5")}>
        <Text style={sx("font-label-bold text-label-md text-on-primary-fixed")}>+{GLASS_ML}</Text>
      </View>
    </PressCard>
  );
};

const styles = StyleSheet.create({
  pips: { flexDirection: "row", gap: 4, marginTop: 6 },
  pip: { width: PIP, height: PIP, borderRadius: PIP / 2 },
  on: { backgroundColor: color.secondary },
  off: { backgroundColor: color.surfaceVariant },
});
