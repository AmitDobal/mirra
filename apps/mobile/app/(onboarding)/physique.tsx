import { Activity, Dumbbell, Shield, Sparkles, Zap, type LucideIcon } from "lucide-react-native";

import { QUIZ_NEXT, youCopy } from "@/content/onboarding-v3";
import { useOnboardingStore } from "@/features/onboarding";
import { useAutoAdvance } from "@/features/onboarding/flow/use-auto-advance";
import { physiqueOrder } from "@/features/onboarding/flow/variants";
import type { PhysiqueId } from "@/features/onboarding/types";
import { AnswerGrid } from "@/features/onboarding/v3/AnswerGrid";
import { QuizScreen } from "@/features/onboarding/v3/QuizScreen";

const ICONS: Record<PhysiqueId, LucideIcon> = {
  lean_cut: Zap,
  athletic: Activity,
  muscular: Dumbbell,
  toned: Sparkles,
  strong: Shield,
};

/**
 * S06g — Physique (order by sex / goal / age). Single pick auto-advances; Skip clears it.
 * Focus areas moved to their own step (S06h). AMI-195 swaps icons for the photo tiles.
 */
const PhysiqueScreen = () => {
  const c = youCopy.physique;
  const { pick, showNext, flow } = useAutoAdvance("physique");
  const physiqueTarget = useOnboardingStore((s) => s.physiqueTarget);
  const setPhysiqueTarget = useOnboardingStore((s) => s.setPhysiqueTarget);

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
      <AnswerGrid
        items={physiqueOrder(flow.ctx).map((id) => ({ id, label: c.options[id], Icon: ICONS[id] }))}
        isSelected={(id) => physiqueTarget === id}
        onPick={(id) => pick(() => setPhysiqueTarget(id))}
      />
    </QuizScreen>
  );
};

export default PhysiqueScreen;
