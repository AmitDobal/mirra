import { useFocusEffect, useIsFocused } from "expo-router";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Pressable, StyleSheet, View, useWindowDimensions } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";

import { reflectCopy } from "@/content/onboarding-v3/reflect";
import { grid, layout, text, tone } from "@/theme/r5";
import { Enter, Screen, Txt, Volt } from "@/ui/kit";
import { useReducedMotion } from "@/ui/motion";
import { DUR, staggerTotal } from "@/ui/motion/motion-tokens";

import type { ReflectId } from "../../flow/flow-table";
import { leaveReflect } from "../../flow/use-flow-step";
import { giveBackVolt, REFLECT_MS, REFLECT_THINK_MS } from "../reflect/reflect-model";
import { useScreenReader } from "../use-screen-reader";
import { DwellBar } from "./DwellBar";

type Props = {
  readonly id: ReflectId;
  /** The number or phrase, styled by the caller with `giveBackType`. */
  readonly big: ReactNode;
  readonly line: string;
  /** Whole-screen reading for screen readers. */
  readonly a11y: string;
  /** Echo under the line (day dots, mini curve, target pills). */
  readonly children?: ReactNode;
  /** Picture between Volt and the number (anatomy figure). Volt shrinks to make room. */
  readonly figure?: ReactNode;
  /** Volt works the number out first (`think`), then cheers when it lands. */
  readonly think?: boolean;
};

/**
 * Give-back screen (r5 spec §8 "Reflect"): Volt cheers, one number, one line, centred in the
 * free space. It moves on by itself after 2.4 s; the bar in the footer shows that, and a tap
 * anywhere skips. With a screen reader on it waits for the tap. Leaving replaces the route,
 * so Back from the next question skips this screen.
 */
export const GiveBackFrame = ({ id, big, line, a11y, children, figure, think = false }: Props) => {
  const { height } = useWindowDimensions();
  const screenReader = useScreenReader();
  const reduced = useReducedMotion();
  const focused = useIsFocused();
  const left = useRef(false);
  const [landed, setLanded] = useState(!think);
  const [hop, setHop] = useState(0);
  const size = giveBackVolt(height, Boolean(figure));

  const leave = useCallback(() => {
    if (left.current) return;
    left.current = true;
    leaveReflect(id);
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      left.current = false;
      if (screenReader) return undefined;
      const t = setTimeout(leave, REFLECT_MS);
      return () => clearTimeout(t);
    }, [leave, screenReader]),
  );

  // Volt says "good": a hop once the number is on screen (or the swap to cheer after thinking).
  useEffect(() => {
    const t = setTimeout(
      () => {
        setLanded(true);
        setHop(1);
      },
      think ? REFLECT_THINK_MS : staggerTotal(2),
    );
    return () => clearTimeout(t);
  }, [think]);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={a11y}
      accessibilityHint={screenReader ? reflectCopy.tapToContinue : undefined}
      onPress={leave}
      style={styles.root}
    >
      <Screen
        scroll={false}
        footer={
          <View style={styles.footer}>
            <DwellBar ms={REFLECT_MS} running={focused && !screenReader && !reduced} />
            <Txt role="bodySm" ink="muted" center>
              {reflectCopy.tapToContinue}
            </Txt>
          </View>
        }
      >
        <View style={styles.body}>
          <Enter index={0}>
            <Volt pose={landed ? "cheer" : "think"} bump={think ? 0 : hop} size={size} paused={!focused} />
          </Enter>
          {figure ? <Enter index={1}>{figure}</Enter> : null}
          <Enter index={figure ? 2 : 1} style={styles.copy}>
            <View style={styles.big}>{big}</View>
            <Animated.View entering={reduced ? undefined : FadeIn.delay(staggerTotal(2)).duration(DUR.quick)}>
              <Txt role="body" ink="muted" center>
                {line}
              </Txt>
            </Animated.View>
          </Enter>
          {children ? (
            <Enter index={figure ? 3 : 2} style={styles.echo}>
              {children}
            </Enter>
          ) : null}
        </View>
      </Screen>
    </Pressable>
  );
};

/** Type for the big line: a counted number, its unit, or a short phrase. */
export const giveBackType = StyleSheet.create({
  number: { ...text.metricXl, flexShrink: 1, color: tone.text, textAlign: "center" },
  unit: { ...text.heading, color: tone.textMuted },
  phrase: { ...text.display, color: tone.text, textAlign: "center" },
  list: { ...text.title, flexShrink: 1, color: tone.text, textAlign: "center" },
});

const styles = StyleSheet.create({
  root: { flex: 1 },
  body: { flex: 1, alignItems: "center", justifyContent: "center", gap: layout.section },
  copy: { alignSelf: "stretch", alignItems: "center", gap: grid.x2 },
  big: { alignSelf: "stretch", alignItems: "center" },
  echo: { alignItems: "center" },
  footer: { gap: grid.x2 },
});
