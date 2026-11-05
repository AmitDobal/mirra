import { Sparkles } from "lucide-react-native";
import { StyleSheet, Text, TextInput, View } from "react-native";

import { onboardingCopy } from "@/content/onboarding";
import { lifestylePlaceholder } from "@/content/onboarding-flow";
import { OnboardingShell, useOnboardingStore } from "@/features/onboarding";
import { CycleToggleCard } from "@/features/onboarding/components/CycleToggleCard";
import { QuizEnter } from "@/features/onboarding/components/QuizEnter";
import { QuizTitle } from "@/features/onboarding/components/QuizTitle";
import { useFlowStep } from "@/features/onboarding/flow/use-flow-step";
import { showsCycleToggle } from "@/features/onboarding/flow/variants";
import { color, font, radius, space, type } from "@/theme/tokens";
import { Button } from "@/ui";

const MAX = 2000;

/** S09c — Free-text routine / likes; female users also get the optional cycle toggle. */
const LifestyleScreen = () => {
  const c = onboardingCopy.lifestyle;
  const flow = useFlowStep("lifestyle");
  const lifestyleNotes = useOnboardingStore((s) => s.lifestyleNotes);
  const cycleAware = useOnboardingStore((s) => s.cycleAware);
  const setLifestyleNotes = useOnboardingStore((s) => s.setLifestyleNotes);
  const setCycleAware = useOnboardingStore((s) => s.setCycleAware);

  const handleSkip = () => {
    setLifestyleNotes("");
    flow.next();
  };

  return (
    <OnboardingShell
      topInset={false}
      footer={
        <>
          <Button label={c.continue} onPress={() => flow.next()} />
          <Button label={c.skip} variant="ghost" onPress={handleSkip} />
        </>
      }
    >
      <QuizTitle eyebrow={c.eyebrow} title={c.title} sub={c.sub} />
      <QuizEnter index={1}>
        <TextInput
          accessibilityLabel={c.title}
          multiline
          textAlignVertical="top"
          maxLength={MAX}
          placeholder={lifestylePlaceholder[flow.ctx.goal] ?? c.placeholder}
          placeholderTextColor={color.outline}
          value={lifestyleNotes}
          onChangeText={setLifestyleNotes}
          style={styles.input}
        />
        <View style={styles.counter}>
          <Text style={styles.meta}>{lifestyleNotes.trim().length > 0 ? "Context saved" : "Optional"}</Text>
          <Text style={styles.count}>{`${lifestyleNotes.length}/${MAX}`}</Text>
        </View>
      </QuizEnter>
      {showsCycleToggle(flow.ctx.sex) ? (
        <QuizEnter index={2}>
          <CycleToggleCard value={cycleAware} onChange={setCycleAware} />
        </QuizEnter>
      ) : null}
      <View style={styles.helper}>
        <View style={styles.helperIcon}>
          <Sparkles size={14} color={color.secondary} />
        </View>
        <Text style={styles.helperText}>{c.helper}</Text>
      </View>
    </OnboardingShell>
  );
};

const small = { fontSize: type.bodySm.size, lineHeight: type.bodySm.line } as const;

const styles = StyleSheet.create({
  input: {
    marginTop: space.lg,
    height: 160,
    padding: space.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: color.surfaceContainerHighest,
    backgroundColor: color.surfaceContainerHigh,
    fontFamily: font.body,
    fontSize: type.bodyMd.size,
    lineHeight: type.bodyMd.line,
    color: color.onSurface,
  },
  counter: { marginTop: space.sm, paddingHorizontal: space.xs, flexDirection: "row", justifyContent: "space-between" },
  meta: { ...small, fontFamily: font.body, color: color.onSurfaceVariant },
  count: { fontFamily: font.label, fontSize: type.labelMd.size, lineHeight: type.labelMd.line, color: color.onSurfaceVariant },
  helper: { marginTop: space.md, flexDirection: "row", alignItems: "center", gap: 12 },
  helperIcon: {
    width: 28,
    height: 28,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: color.surfaceContainerHigh,
  },
  helperText: { ...small, flex: 1, fontFamily: font.body, color: color.onSurfaceVariant },
});

export default LifestyleScreen;
