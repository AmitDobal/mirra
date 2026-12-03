import { QUIZ_NEXT, youCopy } from "@/content/onboarding-v3";
import { useOnboardingStore, type ExperienceId } from "@/features/onboarding";
import { useAutoAdvance } from "@/features/onboarding/flow/use-auto-advance";
import { AnswerList } from "@/features/onboarding/v3/AnswerList";
import { AnswerRow } from "@/features/onboarding/v3/AnswerRow";
import { QuizScreen } from "@/features/onboarding/v3/QuizScreen";
import { SignalBars } from "@/features/onboarding/v3/you/SignalBars";

const LEVEL: Record<ExperienceId, 1 | 2 | 3 | 4> = { new: 1, some_months: 2, one_two_years: 3, three_plus: 4 };
const IDS = Object.keys(youCopy.experience.options) as ExperienceId[];

/** Experience (right after goal): 4 rows with signal bars, single pick auto-advances. */
const ExperienceScreen = () => {
  const c = youCopy.experience;
  const { pick, showNext, flow } = useAutoAdvance("experience");
  const experience = useOnboardingStore((s) => s.experience);
  const setExperience = useOnboardingStore((s) => s.setExperience);
  // The store prefills a default; only a real pick shows as selected.
  const touched = useOnboardingStore((s) => s.touched.experience === true);
  const picked = touched ? experience : null;

  return (
    <QuizScreen
      bubble={c.bubble}
      cta={showNext ? { label: QUIZ_NEXT, disabled: !picked, onPress: flow.next } : undefined}
    >
      <AnswerList>
        {IDS.map((id) => (
          <AnswerRow
            key={id}
            label={c.options[id]}
            glyph={<SignalBars level={LEVEL[id]} selected={picked === id} />}
            selected={picked === id}
            onPress={() => pick(() => setExperience(id))}
          />
        ))}
      </AnswerList>
    </QuizScreen>
  );
};

export default ExperienceScreen;
