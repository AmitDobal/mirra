import {
  Armchair,
  Cable,
  Dumbbell,
  Footprints,
  Home,
  Building2,
  Minus,
  Spline,
  type LucideIcon,
} from "lucide-react-native";

import { QUIZ_NEXT, trainingCopy } from "@/content/onboarding-v3";
import { useOnboardingStore, type EquipmentId } from "@/features/onboarding";
import { useFlowStep } from "@/features/onboarding/flow/use-flow-step";
import { haptics } from "@/lib/haptics";
import { AnswerGrid } from "@/features/onboarding/v3/AnswerGrid";
import { QuizScreen } from "@/features/onboarding/v3/QuizScreen";

const ICONS: Record<EquipmentId, LucideIcon> = {
  full_gym: Building2,
  dumbbells: Dumbbell,
  barbell: Minus,
  machines: Armchair,
  cables: Cable,
  bands: Spline,
  bodyweight: Footprints,
  home_minimal: Home,
};

const IDS = Object.keys(trainingCopy.equipment.options) as EquipmentId[];

/** S07c — Equipment: 8 icon tiles, multi-pick, sticky Next. */
const EquipmentScreen = () => {
  const c = trainingCopy.equipment;
  const flow = useFlowStep("equipment");
  const equipment = useOnboardingStore((s) => s.equipment);
  const toggleEquipment = useOnboardingStore((s) => s.toggleEquipment);

  return (
    <QuizScreen
      bubble={c.bubble}
      cta={{ label: QUIZ_NEXT, disabled: equipment.length === 0, onPress: flow.next }}
    >
      <AnswerGrid
        multi
        items={IDS.map((id) => ({ id, label: c.options[id], Icon: ICONS[id] }))}
        isSelected={(id) => equipment.includes(id)}
        onPick={(id) => {
          haptics.select();
          toggleEquipment(id);
        }}
      />
    </QuizScreen>
  );
};

export default EquipmentScreen;
