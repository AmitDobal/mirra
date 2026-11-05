import { Pressable, StyleSheet, Text, View } from "react-native";

import { daysPicked, QUIZ_NEXT, trainingCopy } from "@/content/onboarding-v3";
import { useOnboardingStore } from "@/features/onboarding";
import { useFlowStep } from "@/features/onboarding/flow/use-flow-step";
import { QuizScreen } from "@/features/onboarding/v3/QuizScreen";
import { haptics } from "@/lib/haptics";
import { color, font, radius, space, type } from "@/theme/tokens";

const DAY_NAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"] as const;

/** S08c — Which days (route `schedule` kept): 7 day circles, prefilled by the flow defaults. */
const ScheduleScreen = () => {
  const c = trainingCopy.days;
  const flow = useFlowStep("schedule");
  const trainingDays = useOnboardingStore((s) => s.trainingDays);
  const toggleTrainingDay = useOnboardingStore((s) => s.toggleTrainingDay);
  const letters = Object.values(c.options);
  const count = trainingDays.filter(Boolean).length;

  return (
    <QuizScreen bubble={c.bubble} cta={{ label: QUIZ_NEXT, disabled: count === 0, onPress: flow.next }}>
      <View style={styles.row}>
        {letters.map((letter, i) => {
          const on = trainingDays[i] === true;
          return (
            <Pressable
              key={DAY_NAMES[i]}
              accessibilityRole="checkbox"
              accessibilityLabel={DAY_NAMES[i]}
              accessibilityState={{ checked: on }}
              onPress={() => {
                haptics.select();
                toggleTrainingDay(i);
              }}
              style={[styles.day, on ? styles.dayOn : null]}
            >
              <Text style={[styles.letter, on ? styles.letterOn : null]}>{letter}</Text>
            </Pressable>
          );
        })}
      </View>
      {count > 0 ? (
        <View style={styles.pill}>
          <Text style={styles.pillText}>{daysPicked(count)}</Text>
        </View>
      ) : null}
    </QuizScreen>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: "row", justifyContent: "space-between" },
  day: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: color.surfaceContainerHigh,
  },
  dayOn: { backgroundColor: color.primaryFixed },
  letter: { fontFamily: font.label, fontSize: type.labelLg.size, color: color.onSurface },
  letterOn: { color: color.onPrimaryFixed },
  pill: {
    marginTop: space.lg,
    alignSelf: "center",
    paddingHorizontal: space.md,
    paddingVertical: space.xs,
    borderRadius: radius.full,
    backgroundColor: color.secondaryContainer,
  },
  pillText: { fontFamily: font.labelBold, fontSize: type.labelMd.size, color: color.onSecondaryContainer },
});

export default ScheduleScreen;
