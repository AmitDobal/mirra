import { Timer } from "lucide-react-native";

import { QUIZ_NEXT, trainingCopy } from "@/content/onboarding-v3";
import { useOnboardingStore, type SessionMinutes } from "@/features/onboarding";
import { useAutoAdvance } from "@/features/onboarding/flow/use-auto-advance";
import { AnswerGrid } from "@/features/onboarding/v3/AnswerGrid";
import { QuizScreen } from "@/features/onboarding/v3/QuizScreen";

const MINUTES: readonly SessionMinutes[] = [20, 30, 45, 60];

/**
 * S08d — Session length (split from S08): 4 tiles, single pick auto-advances. The default
 * comes from the flow (minors / seniors cap 45). AMI-196 swaps in the ring tiles.
 */
const SessionScreen = () => {
  const c = trainingCopy.session;
  const { pick, showNext, flow } = useAutoAdvance("session");
  const sessionMinutes = useOnboardingStore((s) => s.sessionMinutes);
  const setSessionMinutes = useOnboardingStore((s) => s.setSessionMinutes);

  return (
    <QuizScreen bubble={c.bubble} cta={showNext ? { label: QUIZ_NEXT, onPress: flow.next } : undefined}>
      <AnswerGrid
        items={MINUTES.map((m) => ({ id: `${m}`, label: `${m} ${c.options.unit}`, Icon: Timer }))}
        layout="center"
        isSelected={(id) => sessionMinutes === Number(id)}
        onPick={(id) => pick(() => setSessionMinutes(Number(id) as SessionMinutes))}
      />
    </QuizScreen>
  );
};

export default SessionScreen;
