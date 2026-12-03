import { StyleSheet, Text, View } from "react-native";
import { useShallow } from "zustand/react/shallow";

import { fuelTargetCopy } from "@/content/onboarding-v3/plan";
import { grid } from "@/theme/r5";
import { Tag } from "@/ui/kit";

import { useOnboardingStore } from "../../store";
import { useGoalPreview } from "../../use-goal-preview";
import { fuelTargets, fuelView } from "../plan/plan-model";
import { GiveBackFrame, giveBackType } from "../training/GiveBackFrame";

/**
 * R5 fuel: first diet label + avoid echo ("No peanuts. Noted."), with the daily kcal and
 * protein targets from the goal engine as two tags (hidden when unknown).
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
    <GiveBackFrame
      id="fuel"
      a11y={a11y}
      line={v.line}
      big={
        <Text adjustsFontSizeToFit numberOfLines={2} minimumFontScale={0.7} style={giveBackType.phrase}>
          {v.big}
        </Text>
      }
    >
      {t ? (
        <View accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.row}>
          <Tag label={fuelTargetCopy.kcal(t.kcal)} />
          <Tag tone="lilac" label={fuelTargetCopy.protein(t.proteinG)} />
        </View>
      ) : null}
    </GiveBackFrame>
  );
};

const styles = StyleSheet.create({ row: { flexDirection: "row", gap: grid.x2 } });
