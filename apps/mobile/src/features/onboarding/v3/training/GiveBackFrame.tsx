import { useFocusEffect } from "expo-router";
import { useCallback, useRef, type ReactNode } from "react";
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { reflectCopy } from "@/content/onboarding-v3/reflect";
import { useVoltScene } from "@/features/volt";
import { color, font, space, type } from "@/theme/tokens";

import type { ReflectId } from "../../flow/flow-table";
import { leaveReflect } from "../../flow/use-flow-step";
import { REFLECT_MS } from "../reflect/reflect-model";
import { useScreenReader } from "../use-screen-reader";
import { VoltSlot } from "../VoltSlot";

type Props = {
  readonly id: ReflectId;
  /** Big line, styled by the caller (R4 splits number + unit, R5 is one 38 pt line). */
  readonly big: ReactNode;
  readonly line: string;
  /** Whole-screen reading for screen readers. */
  readonly a11y: string;
  readonly children?: ReactNode;
};

/**
 * Give-back frame for R4 / R5 (same contract as `ReflectScreen`, arch v3 §3): header hidden,
 * Volt centre spot (cheer), 2.4 s auto-advance, tap skips, polite live line, waits for a tap
 * with a screen reader on, `replace` on leave so Back skips it. Takes a styled big line so
 * the Stitch s08r / s09r type sizes hold.
 */
export const GiveBackFrame = ({ id, big, line, a11y, children }: Props) => {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const screenReader = useScreenReader();
  const left = useRef(false);
  useVoltScene({ slot: "center", state: "cheer" });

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

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={a11y}
      accessibilityHint={screenReader ? reflectCopy.tapToContinue : undefined}
      onPress={leave}
      style={[styles.root, { paddingTop: Math.max(insets.top, height * 0.22) }]}
    >
      <VoltSlot size="lg" />
      <View style={styles.big}>{big}</View>
      <Text accessibilityLiveRegion="polite" style={styles.line}>
        {line}
      </Text>
      {children ? <View style={styles.echo}>{children}</View> : null}
    </Pressable>
  );
};

export const giveBackType = StyleSheet.create({
  number: {
    fontFamily: font.display,
    fontSize: type.displayLg.size,
    lineHeight: type.displayLg.line,
    letterSpacing: type.displayLg.size * type.displayLg.tracking,
    color: color.onSurface,
  },
  unit: {
    fontFamily: font.headlineSemi,
    fontSize: type.headlineMd.size,
    lineHeight: type.headlineMd.line,
    color: color.onSurfaceVariant,
  },
  phrase: {
    textAlign: "center",
    fontFamily: font.display,
    fontSize: type.displayMetric.size,
    lineHeight: type.displayMetric.line,
    letterSpacing: type.displayMetric.size * type.displayMetric.tracking,
    color: color.onSurface,
  },
});

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: "center", paddingHorizontal: space.margin, backgroundColor: color.background },
  big: { marginTop: space.xl + 12, alignItems: "center" },
  line: {
    marginTop: space.sm,
    textAlign: "center",
    fontFamily: font.bodyMedium,
    fontSize: type.bodyLg.size,
    lineHeight: type.bodyLg.line,
    color: color.onSurfaceVariant,
  },
  echo: { marginTop: space.lg, alignItems: "center" },
});
