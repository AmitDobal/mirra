import {
  Beef,
  Leaf,
  MilkOff,
  MoonStar,
  Sprout,
  Utensils,
  WheatOff,
  type LucideIcon,
} from "lucide-react-native";

import { QUIZ_NEXT, planCopy } from "@/content/onboarding-v3";
import { useOnboardingStore, type DietId } from "@/features/onboarding";
import { useFlowStep } from "@/features/onboarding/flow/use-flow-step";
import { haptics } from "@/lib/haptics";
import { AnswerGrid } from "@/features/onboarding/v3/AnswerGrid";
import { QuizScreen } from "@/features/onboarding/v3/QuizScreen";

const ICONS: Record<DietId, LucideIcon> = {
  no_preference: Utensils,
  high_protein: Beef,
  vegetarian: Leaf,
  vegan: Sprout,
  halal: MoonStar,
  dairy_free: MilkOff,
  gluten_free: WheatOff,
};

const IDS = Object.keys(planCopy.diet.options) as DietId[];

/** S09f — How you eat: 7 icon tiles, multi-pick (`No preference` shows as "Anything"). */
const DietScreen = () => {
  const c = planCopy.diet;
  const flow = useFlowStep("diet");
  const diet = useOnboardingStore((s) => s.diet);
  const toggleDiet = useOnboardingStore((s) => s.toggleDiet);

  return (
    <QuizScreen bubble={c.bubble} cta={{ label: QUIZ_NEXT, disabled: diet.length === 0, onPress: flow.next }}>
      <AnswerGrid
        multi
        items={IDS.map((id) => ({ id, label: c.options[id], Icon: ICONS[id] }))}
        isSelected={(id) => diet.includes(id)}
        onPick={(id) => {
          haptics.select();
          toggleDiet(id);
        }}
      />
    </QuizScreen>
  );
};

export default DietScreen;
