import { router, Stack, useSegments } from "expo-router";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useOnboardingStore } from "@/features/onboarding";
import { FlowHeader } from "@/features/onboarding/components/FlowHeader";
import { QUIZ_HEADER_TOP, quizHeaderFor } from "@/features/onboarding/quiz-v2-model";
import { OnboardingVolt } from "@/features/onboarding/v3/you/OnboardingVolt";
import { color, space } from "@/theme/tokens";
import { transition } from "@/ui/nav";

/**
 * Persistent quiz chrome (arch onboarding-v3-volt §1.3): `FlowHeader` floats over the Stack,
 * outside the sliding screens, and only on quiz routes (an overlay, so mounting it never
 * resizes the screen that is sliding away). Quiz screens reserve the space via
 * `OnboardingShell topInset={false}`. Index / total come from the flow
 * resolver, so changing the goal re-totals and the fill animates. Hidden on give-backs
 * (`reflect/[id]` is not a quiz step).
 */
const QuizHeader = () => {
  const segments = useSegments();
  const insets = useSafeAreaInsets();
  const goal = useOnboardingStore((s) => s.goal);
  const sex = useOnboardingStore((s) => s.sex);
  const experience = useOnboardingStore((s) => s.experience);
  const age = useOnboardingStore((s) => s.age);
  const header = quizHeaderFor(segments.at(-1), { goal, sex, experience, age });
  if (!header) return null;
  return (
    <View style={[styles.header, { paddingTop: insets.top + QUIZ_HEADER_TOP }]}>
      <FlowHeader
        index={header.index}
        total={header.total}
        section={header.section}
        sections={header.sections}
        onBack={() => router.back()}
      />
    </View>
  );
};

const OnboardingLayout = () => (
  <View style={styles.root}>
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: color.background },
        // Forward slides in, swipe / back slides out (Android: iOS-style slide).
        ...transition("push"),
      }}
    >
      <Stack.Screen name="splash" />
      <Stack.Screen name="welcome" />
      <Stack.Screen name="goal" />
      <Stack.Screen name="experience" />
      <Stack.Screen name="sex" />
      <Stack.Screen name="age" />
      <Stack.Screen name="height" />
      <Stack.Screen name="weight" />
      <Stack.Screen name="body-stats" />
      <Stack.Screen name="target" />
      <Stack.Screen name="pace" />
      <Stack.Screen name="physique" />
      <Stack.Screen name="focus" />
      <Stack.Screen name="strength-baseline" />
      <Stack.Screen name="equipment" />
      <Stack.Screen name="schedule" />
      <Stack.Screen name="session" />
      <Stack.Screen name="lifestyle" />
      <Stack.Screen name="cycle" />
      <Stack.Screen name="diet" />
      <Stack.Screen name="avoid" />
      <Stack.Screen name="cuisine" />
      <Stack.Screen name="trainer" />
      <Stack.Screen name="mirror" />
      <Stack.Screen name="reflect/[id]" />
      <Stack.Screen name="generating" />
      <Stack.Screen name="week-reveal" />
      <Stack.Screen name="timeline" />
      <Stack.Screen name="paywall" />
      <Stack.Screen name="auth" />
    </Stack>
    <QuizHeader />
    <OnboardingVolt />
  </View>
);

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.background },
  header: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    paddingHorizontal: space.margin,
    backgroundColor: color.background,
  },
});

export default OnboardingLayout;
