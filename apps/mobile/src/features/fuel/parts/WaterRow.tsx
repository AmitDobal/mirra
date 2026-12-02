import { Droplets } from "lucide-react-native";
import { Text, View } from "react-native";
import Animated from "react-native-reanimated";

import { sx } from "@/theme/sx";
import { useDigitRoll } from "@/ui/motion/micro";
import { IconTile } from "@/ui/visual/IconTile";
import { PressCard } from "@/ui/visual/PressCard";
import { StepPips } from "@/ui/visual/StepPips";

const GLASS_ML = 250;
const toLitres = (ml: number) => `${Math.round(ml / 10) / 100}`;

type Props = {
  readonly loggedMl: number;
  readonly targetMl: number;
  readonly onAdd: (ml: number) => void;
};

/** S50 water action row: litres, 11 pips, `+250` pill (long-press adds 500). */
export const WaterRow = ({ loggedMl, targetMl, onAdd }: Props) => {
  const roll = useDigitRoll(loggedMl);
  const total = Math.max(1, Math.round(targetMl / GLASS_ML));
  return (
    <PressCard
      accessibilityLabel="Add 250 millilitres of water. Long press adds 500."
      onPress={() => onAdd(250)}
      onLongPress={() => onAdd(500)}
      style={sx("flex-row items-center gap-space-sm rounded-lg bg-surface-container-low p-space-sm")}
    >
      <IconTile icon={Droplets} tone="lilac" size={48} />
      <View style={sx("min-w-0 flex-1 gap-1.5")}>
        <Animated.View style={roll}>
          <Text style={sx("font-headline-semi text-body-lg text-on-surface")} numberOfLines={1}>
            {toLitres(loggedMl)} / {toLitres(targetMl)} L
          </Text>
        </Animated.View>
        <StepPips total={total} done={Math.floor(loggedMl / GLASS_ML)} size={7} />
      </View>
      <View style={sx("rounded-full bg-primary-fixed px-3 py-1.5")}>
        <Text style={sx("font-label-bold text-label-md text-on-primary-fixed")}>+250</Text>
      </View>
    </PressCard>
  );
};
