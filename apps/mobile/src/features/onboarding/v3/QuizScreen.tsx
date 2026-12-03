import { router, useFocusEffect, useIsFocused, useRoute } from "expo-router";
import { Info } from "lucide-react-native";
import { useCallback, useState, type ReactNode } from "react";
import { Pressable, StyleSheet, View, useWindowDimensions } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useShallow } from "zustand/react/shallow";

import { haptics } from "@/lib/haptics";
import { grid, layout, tone } from "@/theme/r5";
import { Button, Enter, Screen, Txt, Volt } from "@/ui/kit";
import { useReducedMotion } from "@/ui/motion";
import { DUR } from "@/ui/motion/motion-tokens";

import { FlowHeader } from "../components/FlowHeader";
import { quizHeaderFor, startsSection } from "../quiz-v2-model";
import { useOnboardingStore } from "../store";
import { quizVolt, useQuizVoltStore } from "./quiz-volt";
import { VOLT_INLINE, isTopVolt, quizVoltSize } from "./quiz-volt-layout";

export type QuizAction = {
  readonly label: string;
  readonly onPress: () => void;
  readonly disabled?: boolean;
};

type Props = {
  /** The question, in Volt's words (from `content/onboarding-v3`). */
  readonly bubble: string;
  /** One sentence behind the info button (cycle: "Nothing's tracked."). */
  readonly info?: string;
  readonly children?: ReactNode;
  /** Sticky CTA: only multi-pick / numeric steps (or auto steps with a screen reader on). */
  readonly cta?: QuizAction;
  /** Ghost link under the CTA (Skip / Not sure / Nothing). */
  readonly secondary?: QuizAction;
  readonly scroll?: boolean;
};

/**
 * Quiz step shell (r5 spec §8 "Quiz step"): one `Screen` column. Header = back + progress
 * bar; body = Volt and the question, then the answers; footer = `Next` (56 pt, sticky)
 * and one ghost link. On a step with room to spare Volt stands above the question as the
 * trainer (88 to 160 pt, `quizVoltSize`); on a full step he stays beside it at 56 pt.
 * Volt thinks while the user chooses, cheers when an answer lands and when a new section
 * starts. The question is the screen's first header for screen readers.
 */
export const QuizScreen = ({ bubble, info, children, cta, secondary, scroll = true }: Props) => {
  const step = useRoute().name;
  const focused = useIsFocused();
  const reduced = useReducedMotion();
  const answers = useOnboardingStore(
    useShallow((s) => ({ goal: s.goal, sex: s.sex, experience: s.experience, age: s.age })),
  );
  const header = quizHeaderFor(step, answers);
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const size = quizVoltSize({ step, height, insets, hasCta: Boolean(cta), hasSecondary: Boolean(secondary) });
  const top = isTopVolt(size);
  const volt = useQuizVoltStore();
  const [open, setOpen] = useState(false);
  const milestone = header ? startsSection(header) : false;

  useFocusEffect(
    useCallback(() => {
      // A new section is a milestone: Volt cheers once, then thinks about the question.
      if (milestone) quizVolt.react("cheer");
      else quizVolt.settle();
    }, [milestone]),
  );

  const footer =
    cta || secondary ? (
      <>
        {cta ? <Button label={cta.label} disabled={cta.disabled} onPress={cta.onPress} /> : null}
        {secondary ? (
          <Button
            label={secondary.label}
            variant="ghost"
            size="md"
            disabled={secondary.disabled}
            onPress={secondary.onPress}
          />
        ) : null}
      </>
    ) : undefined;

  return (
    <Screen
      scroll={scroll}
      footer={footer}
      header={
        header ? (
          <FlowHeader index={header.index} total={header.total} section={header.section} onBack={() => router.back()} />
        ) : undefined
      }
    >
      {top ? (
        <Enter index={0} style={styles.trainer}>
          <Volt pose={focused ? volt.pose : "think"} bump={focused ? volt.bump : 0} size={size} paused={!focused} />
        </Enter>
      ) : null}
      <Enter index={top ? 1 : 0} style={[styles.ask, top ? styles.askTop : null]}>
        {top ? (
          // Balances the info button so the question stays centred under Volt.
          info ? <View style={styles.info} /> : null
        ) : (
          <Volt pose={focused ? volt.pose : "think"} bump={focused ? volt.bump : 0} size={VOLT_INLINE} paused={!focused} />
        )}
        <View style={styles.question}>
          <Txt role="heading" header center={top}>
            {bubble}
          </Txt>
          {info && open ? (
            <Animated.View entering={reduced ? undefined : FadeIn.duration(DUR.quick)}>
              <Txt role="bodySm" ink="muted" center={top}>
                {info}
              </Txt>
            </Animated.View>
          ) : null}
        </View>
        {info ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="More info"
            accessibilityState={{ expanded: open }}
            onPress={() => {
              haptics.select();
              setOpen((v) => !v);
            }}
            style={styles.info}
          >
            <Info size={22} color={open ? tone.accent : tone.textMuted} />
          </Pressable>
        ) : null}
      </Enter>
      <Enter index={top ? 2 : 1} style={styles.answers}>
        {children}
      </Enter>
    </Screen>
  );
};

const styles = StyleSheet.create({
  trainer: { alignItems: "center", paddingTop: grid.x2 },
  ask: { minHeight: VOLT_INLINE, flexDirection: "row", alignItems: "center", gap: grid.x3, paddingTop: grid.x2 },
  askTop: { minHeight: 0, paddingTop: grid.x3 },
  question: { minWidth: 0, flex: 1, gap: grid.x1 },
  info: { width: layout.tapMin, height: layout.tapMin, alignItems: "center", justifyContent: "center" },
  answers: { flexGrow: 1, marginTop: layout.section },
});
