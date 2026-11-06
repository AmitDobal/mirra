import { useEffect, useMemo } from "react";

import { QUIZ_NEXT, youCopy } from "@/content/onboarding-v3";
import { useOnboardingStore, type HeightUnit } from "@/features/onboarding";
import { useFlowStep } from "@/features/onboarding/flow/use-flow-step";
import { heightA11y } from "@/features/onboarding/height-input";
import { QuizScreen } from "@/features/onboarding/v3/QuizScreen";
import { MeasureRuler } from "@/features/onboarding/v3/you/MeasureRuler";
import { useVoltGlance } from "@/features/onboarding/v3/you/use-volt-glance";
import {
  bodyDefaults,
  glance,
  heightBig,
  heightLabel,
  heightSpec,
  heightToRuler,
  rulerToHeightCm,
} from "@/features/onboarding/v3/you/you-models";
import { useVoltScene } from "@/features/volt";

const UNITS: readonly HeightUnit[] = ["ft", "cm"];
const LABELS: Record<HeightUnit, (v: number) => string> = {
  ft: (v) => heightLabel(v, "ft"),
  cm: (v) => heightLabel(v, "cm"),
};

/** S05e — Height ruler + ft/cm (sticky Next). First visit: default by sex, ft (Stitch). */
const HeightScreen = () => {
  const c = youCopy.height;
  const flow = useFlowStep("height");
  const heightCm = useOnboardingStore((s) => s.heightCm);
  const heightUnit = useOnboardingStore((s) => s.heightUnit);
  const setHeightCm = useOnboardingStore((s) => s.setHeightCm);
  const setHeightUnit = useOnboardingStore((s) => s.setHeightUnit);
  const look = useVoltGlance();
  useVoltScene({ slot: "quiz" });

  useEffect(() => {
    const s = useOnboardingStore.getState();
    if (s.touched.heightCm) return;
    setHeightUnit("ft");
    setHeightCm(bodyDefaults(s.sex).heightCm);
  }, [setHeightCm, setHeightUnit]);

  const spec = useMemo(() => heightSpec(heightUnit), [heightUnit]);
  const value = heightToRuler(heightCm, heightUnit);

  return (
    <QuizScreen bubble={c.bubble} scroll={false} cta={{ label: QUIZ_NEXT, onPress: flow.next }}>
      <MeasureRuler
        name="height"
        big={heightBig(heightCm, heightUnit)}
        unit={heightUnit === "cm" ? c.options.cm : undefined}
        valueA11y={heightA11y(heightCm, heightUnit)}
        units={UNITS}
        activeUnit={heightUnit}
        onUnit={setHeightUnit}
        spec={spec}
        value={value}
        label={LABELS[heightUnit]}
        onChange={(v) => {
          look(glance(value, v, "x"));
          setHeightCm(rulerToHeightCm(v, heightUnit));
        }}
      />
    </QuizScreen>
  );
};

export default HeightScreen;
