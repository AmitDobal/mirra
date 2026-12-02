import { EggFried, Leaf, MilkOff, Moon, Sprout, Utensils, WheatOff, type LucideIcon } from "lucide-react-native";

import { QUIZ_NEXT, planCopy } from "@/content/onboarding-v3";
import { useOnboardingStore, type DietId } from "@/features/onboarding";
import { useFlowStep } from "@/features/onboarding/flow/use-flow-step";
import { toggleDietPick } from "@/features/onboarding/v3/plan/plan-model";
import { QuizScreen } from "@/features/onboarding/v3/QuizScreen";
import { TileGrid } from "@/features/onboarding/v3/training/TileGrid";
import { useQuizVolt } from "@/features/onboarding/v3/training/use-quiz-volt";

const ICONS: Record<DietId, LucideIcon> = {
  no_preference: Utensils,
  high_protein: EggFried,
  vegetarian: Leaf,
  vegan: Sprout,
  halal: Moon,
  dairy_free: MilkOff,
  gluten_free: WheatOff,
};

const IDS = Object.keys(planCopy.diet.options) as DietId[];

/**
 * S09f — How you eat: 7 icon tiles, multi-pick (`no_preference` shows as "Anything" and is
 * exclusive: it never rides along with a real diet, which drives meal safety server-side).
 */
const DietScreen = () => {
  const c = planCopy.diet;
  const flow = useFlowStep("diet");
  const diet = useOnboardingStore((s) => s.diet);
  const toggleDiet = useOnboardingStore((s) => s.toggleDiet);
  useQuizVolt({ answered: diet.length > 0 });

  // Apply the exclusive rule through the store's own toggle (every id that changes).
  const toggle = (id: DietId) => {
    const next = toggleDietPick(diet, id);
    for (const d of IDS) if (diet.includes(d) !== next.includes(d)) toggleDiet(d);
  };

  return (
    <QuizScreen bubble={c.bubble} cta={{ label: QUIZ_NEXT, disabled: diet.length === 0, onPress: flow.next }}>
      <TileGrid
        face="headline"
        items={IDS.map((id) => ({ id, label: c.options[id], Icon: ICONS[id] }))}
        isSelected={(id) => diet.includes(id)}
        onToggle={toggle}
      />
    </QuizScreen>
  );
};

export default DietScreen;
