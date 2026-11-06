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
import { StyleSheet, TextInput, View } from "react-native";

import { QUIZ_NEXT, planCopy } from "@/content/onboarding-v3";
import { CUISINE_OPTIONS } from "@/content/cuisines";
import { useOnboardingStore, type CuisineId } from "@/features/onboarding";
import { useFlowStep } from "@/features/onboarding/flow/use-flow-step";
import { QuizScreen } from "@/features/onboarding/v3/QuizScreen";
import { TileGrid } from "@/features/onboarding/v3/training/TileGrid";
import { useQuizVolt } from "@/features/onboarding/v3/training/use-quiz-volt";
import { color, font, radius, space, type } from "@/theme/tokens";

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
  useQuizVolt({ answered: cuisines.length > 0 });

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
          <TextInput
            autoFocus
            accessibilityLabel={c.options.other}
            placeholder={c.placeholder}
            placeholderTextColor={color.outline}
            value={cuisineOther}
            onChangeText={setCuisineOther}
            maxLength={200}
            returnKeyType="done"
            style={styles.input}
          />
        </View>
      ) : null}
    </QuizScreen>
  );
};

const styles = StyleSheet.create({
  otherWrap: { marginTop: space.md },
  input: {
    height: 56,
    paddingHorizontal: 20,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: color.surfaceContainerHigh,
    backgroundColor: color.surfaceContainerLow,
    fontFamily: font.body,
    fontSize: type.bodyMd.size,
    color: color.onSurface,
  },
});

export default CuisineScreen;
