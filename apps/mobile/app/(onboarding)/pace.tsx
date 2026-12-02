import { useMemo } from "react";

import { QUIZ_NEXT, youCopy } from "@/content/onboarding-v3";
import { useOnboardingStore } from "@/features/onboarding";
import { useAutoAdvance } from "@/features/onboarding/flow/use-auto-advance";
import { goalToday, useGoalSource } from "@/features/onboarding/use-goal-preview";
import { QuizScreen } from "@/features/onboarding/v3/QuizScreen";
import { PaceTiles } from "@/features/onboarding/v3/you/PaceTiles";
import { paceEtas } from "@/features/onboarding/v3/you/you-models";
import { useVoltScene, volt } from "@/features/volt";

/**
 * S06f — Pace (lose / build, adults only; minors keep `steady` via the flow table + guard).
 * Two tiles with the goal-engine ETA each; a pick leans Volt toward it and auto-advances.
 */
const PaceScreen = () => {
  const c = youCopy.pace;
  const { pick, showNext, flow } = useAutoAdvance("pace");
  const pace = useOnboardingStore((s) => s.pace);
  const setPace = useOnboardingStore((s) => s.setPace);
  const touched = useOnboardingStore((s) => s.touched.pace === true);
  const source = useGoalSource();
  const etas = useMemo(() => paceEtas(source, goalToday()), [source]);
  useVoltScene({ slot: "quiz", nudge: { answered: touched } });

  return (
    <QuizScreen bubble={c.bubble} cta={showNext ? { label: QUIZ_NEXT, onPress: flow.next } : undefined}>
      <PaceTiles
        labels={c.options}
        etas={etas}
        selected={touched ? pace : null}
        onPick={(id) =>
          pick(() => {
            volt.lookAt({ x: id === "steady" ? -0.2 : 1, y: 0.8 });
            setPace(id);
          })
        }
      />
    </QuizScreen>
  );
};

export default PaceScreen;
