import { StyleSheet, View } from "react-native";

import { QUIZ_NEXT, planCopy } from "@/content/onboarding-v3";
import { useOnboardingStore } from "@/features/onboarding";
import { useFlowStep } from "@/features/onboarding/flow/use-flow-step";
import { SampleLine, TrainerCards } from "@/features/onboarding/v3/plan/TrainerCards";
import { QuizScreen } from "@/features/onboarding/v3/QuizScreen";
import { useQuizVolt } from "@/features/onboarding/v3/training/use-quiz-volt";

/** S09i — How should I talk to you: 6 persona cards + sample line. Volt cheers on a pick. */
const TrainerScreen = () => {
  const c = planCopy.trainer;
  const flow = useFlowStep("trainer");
  const trainerPersona = useOnboardingStore((s) => s.trainerPersona);
  const setTrainerPersona = useOnboardingStore((s) => s.setTrainerPersona);
  const react = useQuizVolt({ answered: true });

  return (
    <QuizScreen bubble={c.bubble} cta={{ label: QUIZ_NEXT, onPress: flow.next }}>
      <TrainerCards
        value={trainerPersona}
        onSelect={(id) => {
          setTrainerPersona(id);
          react("cheer");
        }}
      />
      <View style={styles.strip}>
        <SampleLine personaId={trainerPersona} />
      </View>
    </QuizScreen>
  );
};

const styles = StyleSheet.create({ strip: { marginBottom: 8 } });

export default TrainerScreen;
