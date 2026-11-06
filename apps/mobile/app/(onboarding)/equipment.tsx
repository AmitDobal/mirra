import {
  Building2,
  Dumbbell,
  Home,
  Infinity as Bands,
  Link2,
  PersonStanding,
  Settings,
} from "lucide-react-native";

import { QUIZ_NEXT, trainingCopy } from "@/content/onboarding-v3";
import { useOnboardingStore, type EquipmentId } from "@/features/onboarding";
import { useFlowStep } from "@/features/onboarding/flow/use-flow-step";
import { QuizScreen } from "@/features/onboarding/v3/QuizScreen";
import { BarbellIcon } from "@/features/onboarding/v3/training/BarbellIcon";
import { TileGrid, type TileIcon } from "@/features/onboarding/v3/training/TileGrid";
import { useQuizVolt } from "@/features/onboarding/v3/training/use-quiz-volt";

/** Stitch s07c glyphs (Material Symbols there; nearest lucide here). */
const ICONS: Record<EquipmentId, TileIcon> = {
  full_gym: Building2,
  dumbbells: Dumbbell,
  barbell: BarbellIcon,
  machines: Settings,
  cables: Link2,
  bands: Bands,
  bodyweight: PersonStanding,
  home_minimal: Home,
};

const IDS = Object.keys(trainingCopy.equipment.options) as EquipmentId[];

/** S07c — Equipment: 8 icon tiles, multi-pick, sticky Next. Volt idles, nudges if empty. */
const EquipmentScreen = () => {
  const c = trainingCopy.equipment;
  const flow = useFlowStep("equipment");
  const equipment = useOnboardingStore((s) => s.equipment);
  const toggleEquipment = useOnboardingStore((s) => s.toggleEquipment);
  useQuizVolt({ answered: equipment.length > 0 });

  return (
    <QuizScreen
      bubble={c.bubble}
      cta={{ label: QUIZ_NEXT, disabled: equipment.length === 0, onPress: flow.next }}
    >
      <TileGrid
        items={IDS.map((id) => ({ id, label: c.options[id], Icon: ICONS[id] }))}
        isSelected={(id) => equipment.includes(id)}
        onToggle={toggleEquipment}
      />
    </QuizScreen>
  );
};

export default EquipmentScreen;
