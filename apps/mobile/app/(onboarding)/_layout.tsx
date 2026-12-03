import { Stack } from "expo-router";

import { tone } from "@/theme/r5";
import { transition } from "@/ui/nav";

/**
 * Onboarding stack (r5). Every screen is one kit `Screen` that draws its own header, body
 * and sticky footer in normal flow, so nothing floats over the stack here.
 */
const OnboardingLayout = () => (
  <Stack
    screenOptions={{
      headerShown: false,
      contentStyle: { backgroundColor: tone.canvas },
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
);

export default OnboardingLayout;
