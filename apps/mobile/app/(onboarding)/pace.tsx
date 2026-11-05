import { Rabbit, Turtle } from "lucide-react-native";

import { QUIZ_NEXT, youCopy } from "@/content/onboarding-v3";
import { useOnboardingStore, type PaceId } from "@/features/onboarding";
import { useAutoAdvance } from "@/features/onboarding/flow/use-auto-advance";
import { AnswerGrid } from "@/features/onboarding/v3/AnswerGrid";
import { QuizScreen } from "@/features/onboarding/v3/QuizScreen";

/**
 * S06f — Pace (lose / build, adults only; minors keep `steady` via the flow table + guard).
 * Two tiles, single pick auto-advances. AMI-195 adds the per-pace engine ETA.
 */
const PaceScreen = () => {
  const c = youCopy.pace;
  const { pick, showNext, flow } = useAutoAdvance("pace");
  const pace = useOnboardingStore((s) => s.pace);
  const setPace = useOnboardingStore((s) => s.setPace);

  const items: { id: PaceId; label: string; Icon: typeof Turtle }[] = [
    { id: "steady", label: c.options.steady, Icon: Turtle },
    { id: "aggressive", label: c.options.aggressive, Icon: Rabbit },
  ];

  return (
    <QuizScreen bubble={c.bubble} cta={showNext ? { label: QUIZ_NEXT, onPress: flow.next } : undefined}>
      <AnswerGrid
        items={items}
        layout="center"
        isSelected={(id) => pace === id}
        onPick={(id) => pick(() => setPace(id))}
      />
    </QuizScreen>
  );
};

export default PaceScreen;
