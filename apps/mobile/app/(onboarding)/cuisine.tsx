import {
  Apple,
  Bean,
  CookingPot,
  Fish,
  Flame,
  Hamburger,
  Leaf,
  Plus,
  Salad,
  Soup,
  type LucideIcon,
} from "lucide-react-native";
import { StyleSheet, View } from "react-native";

import { QUIZ_NEXT, planCopy } from "@/content/onboarding-v3";
import { CUISINE_OPTIONS } from "@/content/cuisines";
import { useOnboardingStore, type CuisineId } from "@/features/onboarding";
import { useFlowStep } from "@/features/onboarding/flow/use-flow-step";
import { QuizInput } from "@/features/onboarding/v3/QuizInput";
import { QuizScreen } from "@/features/onboarding/v3/QuizScreen";
import { TileGrid } from "@/features/onboarding/v3/training/TileGrid";
import { grid } from "@/theme/r5";

/** Stitch s09h glyphs (Material Symbols there; nearest lucide here). */
const ICONS: Record<CuisineId, LucideIcon> = {
  mediterranean: Leaf,
  american: Hamburger,
  mexican: Apple,
  chinese: Soup,
  japanese: Fish,
  thai: Salad,
  korean: Flame,
  indian: CookingPot,
  middle_eastern: Bean,
  other: Plus,
};

/** S09h — Food you love: 10 icon tiles, multi-pick (min 1); Other opens free text. */
const CuisineScreen = () => {
  const c = planCopy.cuisine;
  const flow = useFlowStep("cuisine");
  const cuisines = useOnboardingStore((s) => s.cuisines);
  const cuisineOther = useOnboardingStore((s) => s.cuisineOther);
  const toggleCuisine = useOnboardingStore((s) => s.toggleCuisine);
  const setCuisineOther = useOnboardingStore((s) => s.setCuisineOther);

  const otherSelected = cuisines.includes("other");
  const canContinue = cuisines.length > 0 && (!otherSelected || cuisineOther.trim().length > 0);

  return (
    <QuizScreen bubble={c.bubble} cta={{ label: QUIZ_NEXT, disabled: !canContinue, onPress: flow.next }}>
      <TileGrid
        size="sm"
        items={CUISINE_OPTIONS.map((o) => ({ id: o.id, label: o.label, Icon: ICONS[o.id] }))}
        isSelected={(id) => cuisines.includes(id)}
        onToggle={toggleCuisine}
      />
      {otherSelected ? (
        <View style={styles.otherWrap}>
          <QuizInput
            autoFocus
            accessibilityLabel={c.options.other}
            placeholder={c.placeholder}
            value={cuisineOther}
            onChangeText={setCuisineOther}
            maxLength={200}
          />
        </View>
      ) : null}
    </QuizScreen>
  );
};

const styles = StyleSheet.create({ otherWrap: { marginTop: grid.x4 } });

export default CuisineScreen;
