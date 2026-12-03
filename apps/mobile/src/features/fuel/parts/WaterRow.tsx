import { Droplet } from "lucide-react-native";
import { StyleSheet, View } from "react-native";
import Animated from "react-native-reanimated";

import { grid, layout, radii, tone } from "@/theme/r5";
import { Button, Card, ProgressFill, Txt } from "@/ui/kit";
import { useDigitRoll } from "@/ui/motion/micro";

import { GLASS_ML, waterLine } from "./fuel-model";

type Props = {
  readonly loggedMl: number;
  readonly targetMl: number;
  readonly onAdd: (ml: number) => void;
};

/**
 * Water row (audit F-02): litres as words (`0.5 of 2.75 L`), one bar instead of 11 dots, and
 * a button that says its unit (`+250 ml`). The number rolls and the bar fills on each add.
 */
export const WaterRow = ({ loggedMl, targetMl, onAdd }: Props) => {
  const roll = useDigitRoll(loggedMl);
  const line = waterLine(loggedMl, targetMl);
  return (
    <Card>
      <View style={styles.row}>
        <View style={styles.icon}>
          <Droplet size={22} color={tone.accent2} />
        </View>
        <View accessible accessibilityRole="text" accessibilityLabel={`Water: ${line.replace(" L", " litres")}`} style={styles.copy}>
          <Txt role="label">Water</Txt>
          <Animated.View style={roll}>
            <Txt role="subhead" numberOfLines={1} fit>
              {line}
            </Txt>
          </Animated.View>
        </View>
        <Button
          variant="secondary"
          size="md"
          inline
          label={`+${GLASS_ML} ml`}
          accessibilityLabel={`Add ${GLASS_ML} millilitres of water`}
          onPress={() => onAdd(GLASS_ML)}
          style={styles.add}
        />
      </View>
      <View style={styles.bar}>
        <ProgressFill value={loggedMl} target={targetMl} tone="lilac" height={6} />
      </View>
    </Card>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: grid.x3 },
  icon: {
    width: layout.control,
    height: layout.control,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.pill,
    backgroundColor: tone.cardRaised,
  },
  copy: { minWidth: 0, flex: 1 },
  add: { alignSelf: "center" },
  bar: { marginTop: grid.x3 },
});
