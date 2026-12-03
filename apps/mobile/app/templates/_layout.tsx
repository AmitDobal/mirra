import { Stack } from "expo-router";

import { color } from "@/theme/tokens";
import { transition } from "@/ui/nav";

/** My workouts stack (r6 §8): root stack, no dock. The lift picker is a modal over the editor. */
const TemplatesLayout = () => (
  <Stack
    screenOptions={{
      headerShown: false,
      contentStyle: { backgroundColor: color.background },
      ...transition("push"),
    }}
  >
    <Stack.Screen name="index" />
    <Stack.Screen name="new" />
    <Stack.Screen name="[id]" />
    <Stack.Screen name="ask" />
    <Stack.Screen name="pick" options={{ presentation: "modal" }} />
  </Stack>
);

export default TemplatesLayout;
