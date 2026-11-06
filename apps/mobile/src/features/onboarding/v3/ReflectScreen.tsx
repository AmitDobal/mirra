import { useFocusEffect } from "expo-router";
import { useCallback, useRef, type ReactNode } from "react";
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { reflectCopy } from "@/content/onboarding-v3/reflect";
import { color, font, space, type } from "@/theme/tokens";

import type { ReflectId } from "../flow/flow-table";
import { leaveReflect } from "../flow/use-flow-step";
import { REFLECT_MS, type ReflectView } from "./reflect/reflect-model";
import { useScreenReader } from "./use-screen-reader";
import { VoltSlot } from "./VoltSlot";

type Props = {
  readonly id: ReflectId;
  readonly view: ReflectView;
  /** Optional echo under the line (day dots, mini curve, figure). */
  readonly children?: ReactNode;
  /** Volt top as a fraction of window height: 0.22 default, 0.18 with a figure/chart. */
  readonly top?: number;
  /** Smaller unit after the big number (Stitch s05s `1,460 kcal`). */
  readonly unit?: string;
  /** Between Volt and the big line (Stitch s06s figure echo). */
  readonly figure?: ReactNode;
  /** `headline` = headline-lg big line (s06s area list); default display-lg. */
  readonly bigSize?: "display" | "headline";
};

/**
 * Give-back shell (arch v3 §3, Stitch s05r): header hidden, Volt center (`lg`), one big
 * number + one line. Advances after 2.4 s; a tap anywhere skips; the line is a polite live
 * region. With a screen reader on it waits for a tap. Leaving replaces the route, so Back
 * from the next question skips this screen.
 */
export const ReflectScreen = ({ id, view, children, top = 0.22, unit, figure, bigSize = "display" }: Props) => {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const screenReader = useScreenReader();
  const left = useRef(false);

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
      accessibilityLabel={`${view.big}${unit ? ` ${unit}` : ""}. ${view.line}`}
      accessibilityHint={screenReader ? reflectCopy.tapToContinue : undefined}
      onPress={leave}
      style={[styles.root, { paddingTop: Math.max(insets.top, height * top) }]}
    >
      <VoltSlot size="lg" />
      {figure ? <View style={styles.figure}>{figure}</View> : null}
      <View style={[styles.bigRow, figure ? styles.bigAfterFigure : null]}>
        <Text style={bigSize === "headline" ? styles.bigHeadline : styles.big}>{view.big}</Text>
        {unit ? <Text style={styles.unit}>{unit}</Text> : null}
      </View>
      <Text accessibilityLiveRegion="polite" style={styles.line}>
        {view.line}
      </Text>
      {children ? <View style={styles.echo}>{children}</View> : null}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: "center", paddingHorizontal: space.margin, backgroundColor: color.background },
  figure: { marginTop: space.lg + 4, alignItems: "center" },
  bigRow: { marginTop: space.xl + 12, flexDirection: "row", alignItems: "baseline", justifyContent: "center", gap: 6 },
  bigAfterFigure: { marginTop: space.lg + 4 },
  bigHeadline: {
    textAlign: "center",
    fontFamily: font.headline,
    fontSize: type.headlineLg.size,
    lineHeight: type.headlineLg.line,
    letterSpacing: type.headlineLg.size * type.headlineLg.tracking,
    color: color.onSurface,
  },
  unit: {
    fontFamily: font.headlineSemi,
    fontSize: type.headlineMd.size,
    lineHeight: type.headlineMd.line,
    color: color.onSurfaceVariant,
  },
  big: {
    textAlign: "center",
    fontFamily: font.display,
    fontSize: type.displayLg.size,
    lineHeight: type.displayLg.line,
    letterSpacing: type.displayLg.size * type.displayLg.tracking,
    color: color.onSurface,
  },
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
