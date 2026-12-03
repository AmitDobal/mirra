import { Briefcase, Footprints, Moon, MoonStar, Pill, Plane, Sunrise, type LucideIcon } from "lucide-react-native";
import { StyleSheet, View } from "react-native";

import { lifestylePhrase, QUIZ_NEXT, trainingCopy } from "@/content/onboarding-v3";
import { useOnboardingStore } from "@/features/onboarding";
import { useFlowStep } from "@/features/onboarding/flow/use-flow-step";
import { QuizScreen } from "@/features/onboarding/v3/QuizScreen";
import { setNoteTyped, splitNotes, toggleNotePhrase } from "@/features/onboarding/v3/training/chip-notes";
import { QuizInput } from "@/features/onboarding/v3/QuizInput";
import { PickChips } from "@/features/onboarding/v3/training/PickChips";
import { grid } from "@/theme/r5";

type LifestyleId = keyof typeof trainingCopy.lifestyle.options;

const ICONS: Record<LifestyleId, LucideIcon> = {
  desk: Briefcase,
  feet: Footprints,
  nights: Moon,
  travel: Plane,
  early: Sunrise,
  owl: MoonStar,
  injury: Pill,
};

const IDS = Object.keys(trainingCopy.lifestyle.options) as LifestyleId[];
const PHRASES = IDS.map((id) => lifestylePhrase(trainingCopy.lifestyle.options[id]));
const phraseOf = (id: LifestyleId) => lifestylePhrase(trainingCopy.lifestyle.options[id]);
/** Contract cap for `lifestyleNotes` (onboarding body) minus room for the chip phrases. */
const TYPED_MAX = 2000 - PHRASES.join(" ").length - 1;

/**
 * S09d — Anything about your days: 7 icon chips (each adds exactly its phrase to
 * `lifestyleNotes`) + "Or type it…" (the typed part only; chips never overwrite it).
 * Optional: Skip clears it.
 */
const LifestyleScreen = () => {
  const c = trainingCopy.lifestyle;
  const flow = useFlowStep("lifestyle");
  const notes = useOnboardingStore((s) => s.lifestyleNotes);
  const setNotes = useOnboardingStore((s) => s.setLifestyleNotes);
  const { picked, typed } = splitNotes(notes, PHRASES);

  const handleSkip = () => {
    setNotes("");
    flow.next();
  };

  return (
    <QuizScreen
      bubble={c.bubble}
      cta={{ label: QUIZ_NEXT, onPress: flow.next }}
      secondary={{ label: c.buttons[1], onPress: handleSkip }}
    >
      <PickChips
        items={IDS.map((id) => ({ id, label: c.options[id], Icon: ICONS[id] }))}
        isSelected={(id) => picked.includes(phraseOf(id))}
        onToggle={(id) => setNotes(toggleNotePhrase(notes, phraseOf(id), PHRASES))}
      />
      <View style={styles.input}>
        <QuizInput
          accessibilityLabel={c.placeholder}
          maxLength={TYPED_MAX}
          placeholder={c.placeholder}
          value={typed}
          onChangeText={(text) => setNotes(setNoteTyped(notes, PHRASES, text))}
        />
      </View>
    </QuizScreen>
  );
};

const styles = StyleSheet.create({ input: { marginTop: grid.x5 } });

export default LifestyleScreen;
