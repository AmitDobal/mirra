import { StyleSheet, Text, View } from "react-native";
import { useShallow } from "zustand/react/shallow";

import { fuelTargetCopy } from "@/content/onboarding-v3/plan";
import { color, font, radius, type } from "@/theme/tokens";

import { useOnboardingStore } from "../../store";
import { useGoalPreview } from "../../use-goal-preview";
import { fuelTargets, fuelView } from "../plan/plan-model";
import { GiveBackFrame, giveBackType } from "../training/GiveBackFrame";

/**
 * R5 fuel (Stitch s09r): first diet label + avoid echo ("No peanuts. Noted."), with the daily
 * kcal / protein targets from the goal engine as a small echo (hidden when unknown).
 */
export const FuelReflect = () => {
  const a = useOnboardingStore(
    useShallow((s) => ({ diet: s.diet, foodsToAvoid: s.foodsToAvoid, sex: s.sex, weightKg: s.weightKg })),
  );
  const { projection } = useGoalPreview();
  const v = fuelView(a);
  const t = fuelTargets(a, projection.kcalHint);
  const a11y = [v.big, v.line, t ? fuelTargetCopy.a11y(t.kcal, t.proteinG) : ""].filter(Boolean).join(". ");
  return (
    <GiveBackFrame id="fuel" a11y={a11y} line={v.line} big={<Text style={giveBackType.phrase}>{v.big}</Text>}>
      {t ? (
        <View accessible={false} importantForAccessibility="no-hide-descendants" style={styles.row}>
          <Text style={styles.pill}>{fuelTargetCopy.kcal(t.kcal)}</Text>
          <Text style={styles.pill}>{fuelTargetCopy.protein(t.proteinG)}</Text>
        </View>
      ) : null}
    </GiveBackFrame>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: 8 },
  pill: {
    overflow: "hidden",
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: radius.full,
    backgroundColor: color.surfaceContainerHigh,
    fontFamily: font.label,
    fontSize: type.labelLg.size,
    lineHeight: type.labelLg.line,
    color: color.onSurface,
  },
});
