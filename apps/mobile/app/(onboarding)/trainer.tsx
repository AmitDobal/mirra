import { QUIZ_NEXT, planCopy } from "@/content/onboarding-v3";
import { useOnboardingStore } from "@/features/onboarding";
import { useFlowStep } from "@/features/onboarding/flow/use-flow-step";
import { QuizScreen } from "@/features/onboarding/v3/QuizScreen";
import { PersonaGrid, VoicePreviewBar } from "@/features/trainer";

/** S09i — Trainer persona cards + sample line. Stored as `trainerPersona`. */
const TrainerScreen = () => {
  const c = planCopy.trainer;
  const flow = useFlowStep("trainer");
  const trainerPersona = useOnboardingStore((s) => s.trainerPersona);
  const setTrainerPersona = useOnboardingStore((s) => s.setTrainerPersona);

  return (
    <QuizScreen bubble={c.bubble} cta={{ label: QUIZ_NEXT, onPress: flow.next }}>
      <PersonaGrid value={trainerPersona} onSelect={setTrainerPersona} />
      <VoicePreviewBar personaId={trainerPersona} />
    </QuizScreen>
  );
};

export default TrainerScreen;
