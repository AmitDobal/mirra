import { daysPicked, QUIZ_NEXT, trainingCopy } from "@/content/onboarding-v3";
import { useOnboardingStore } from "@/features/onboarding";
import { useFlowStep } from "@/features/onboarding/flow/use-flow-step";
import { QuizScreen } from "@/features/onboarding/v3/QuizScreen";
import { DayCircles } from "@/features/onboarding/v3/training/DayCircles";
import { useQuizVolt } from "@/features/onboarding/v3/training/use-quiz-volt";

/**
 * S08c — Which days (route `schedule` kept): 7 day circles prefilled by the flow defaults,
 * count pill under them. Volt nods on each day tick.
 */
const ScheduleScreen = () => {
  const c = trainingCopy.days;
  const flow = useFlowStep("schedule");
  const trainingDays = useOnboardingStore((s) => s.trainingDays);
  const toggleTrainingDay = useOnboardingStore((s) => s.toggleTrainingDay);
  const count = trainingDays.filter(Boolean).length;
  const react = useQuizVolt({ answered: count > 0 });

  return (
    <QuizScreen bubble={c.bubble} cta={{ label: QUIZ_NEXT, disabled: count === 0, onPress: flow.next }}>
      <DayCircles
        letters={Object.values(c.options)}
        days={trainingDays}
        countLabel={count > 0 ? daysPicked(count) : null}
        onToggle={(i) => {
          toggleTrainingDay(i);
          react("cheer");
        }}
      />
    </QuizScreen>
  );
};

export default ScheduleScreen;
