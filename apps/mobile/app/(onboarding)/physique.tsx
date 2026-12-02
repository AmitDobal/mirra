import { useMemo } from "react";

import { QUIZ_NEXT, youCopy } from "@/content/onboarding-v3";
import { useOnboardingStore } from "@/features/onboarding";
import { useAutoAdvance } from "@/features/onboarding/flow/use-auto-advance";
import { physiqueOrder } from "@/features/onboarding/flow/variants";
import { QuizScreen } from "@/features/onboarding/v3/QuizScreen";
import { PhysiqueTiles } from "@/features/onboarding/v3/you/PhysiqueTiles";
import { physiqueArt } from "@/features/onboarding/v3/you/you-models";
import { useVoltScene } from "@/features/volt";

/**
 * S06g — Physique photo tiles, order by sex / goal / age (`physiqueOrder`), art by sex
 * (`physiqueArt`: prefer_not = mixed). Single pick cheers + auto-advances; Skip clears it.
 */
const PhysiqueScreen = () => {
  const c = youCopy.physique;
  const { pick, showNext, flow } = useAutoAdvance("physique");
  const physiqueTarget = useOnboardingStore((s) => s.physiqueTarget);
  const setPhysiqueTarget = useOnboardingStore((s) => s.setPhysiqueTarget);
  const order = useMemo(() => physiqueOrder(flow.ctx), [flow.ctx]);
  const art = useMemo(() => physiqueArt(flow.ctx.sex, order.length), [flow.ctx.sex, order.length]);
  useVoltScene({ slot: "quiz", nudge: { answered: physiqueTarget !== null } });

  const handleSkip = () => {
    setPhysiqueTarget(null);
    flow.next();
  };

  return (
    <QuizScreen
      bubble={c.bubble}
      cta={showNext ? { label: QUIZ_NEXT, disabled: !physiqueTarget, onPress: flow.next } : undefined}
      secondary={{ label: c.buttons[0], onPress: handleSkip }}
    >
      <PhysiqueTiles
        order={order}
        art={art}
        labels={c.options}
        selected={physiqueTarget}
        onPick={(id) => pick(() => setPhysiqueTarget(id))}
      />
    </QuizScreen>
  );
};

export default PhysiqueScreen;
