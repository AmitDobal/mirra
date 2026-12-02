import { QUIZ_NEXT, trainingCopy } from "@/content/onboarding-v3";
import { useOnboardingStore, type SessionMinutes } from "@/features/onboarding";
import { useAutoAdvance } from "@/features/onboarding/flow/use-auto-advance";
import { QuizScreen } from "@/features/onboarding/v3/QuizScreen";
import { RingTiles } from "@/features/onboarding/v3/training/RingTiles";
import { SESSION_MINUTES } from "@/features/onboarding/v3/training/training-model";
import { useQuizVolt } from "@/features/onboarding/v3/training/use-quiz-volt";

/**
 * S08d — Session length: 4 ring tiles, single pick auto-advances (Volt cheers through
 * `useAutoAdvance`). The default comes from the flow (minors / seniors cap 45).
 */
const SessionScreen = () => {
  const c = trainingCopy.session;
  const { pick, showNext, flow } = useAutoAdvance("session");
  const sessionMinutes = useOnboardingStore((s) => s.sessionMinutes);
  const touched = useOnboardingStore((s) => s.touched.sessionMinutes === true);
  const setSessionMinutes = useOnboardingStore((s) => s.setSessionMinutes);
  useQuizVolt({ answered: touched });

  return (
    <QuizScreen bubble={c.bubble} cta={showNext ? { label: QUIZ_NEXT, onPress: flow.next } : undefined}>
      <RingTiles
        minutes={SESSION_MINUTES}
        unit={c.options.unit}
        isSelected={(m) => sessionMinutes === m}
        onPick={(m) => pick(() => setSessionMinutes(m as SessionMinutes))}
      />
    </QuizScreen>
  );
};

export default SessionScreen;
