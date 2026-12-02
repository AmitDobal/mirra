import { router } from "expo-router";
import { ChevronLeft } from "lucide-react-native";
import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Svg, { Path, Rect } from "react-native-svg";

import { color, font, radius, space, type } from "@/theme/tokens";
import { useColdBackFallback } from "@/ui/nav/use-cold-back";

type Props = {
  readonly title: string;
  /** Right 40 pt slot (s58 ladder, s61 share). Empty = spacer. */
  readonly right?: ReactNode;
};

/** Back with no history (cold deep link) → You tab, never an app exit / onboarding. */
const goBack = () => {
  if (router.canGoBack()) router.back();
  else router.replace("/(tabs)/you");
};

/** s58 `stairs` glyph (no lucide equivalent): framed steps. */
export const StairsIcon = ({ size = 20 }: { readonly size?: number }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Rect x={3.5} y={3.5} width={17} height={17} rx={2.5} stroke={color.onSurface} strokeWidth={2} />
    <Path d="M7.5 16.5h3v-3h3v-3h3v-3" stroke={color.onSurface} strokeWidth={2} strokeLinejoin="round" />
  </Svg>
);

/** 40 pt round icon button used in the s58–s61 top bars. */
export const TopBarButton = ({
  label,
  onPress,
  children,
}: {
  readonly label: string;
  readonly onPress: () => void;
  readonly children: ReactNode;
}) => (
  <Pressable
    accessibilityRole="button"
    accessibilityLabel={label}
    hitSlop={8}
    onPress={onPress}
    style={({ pressed }) => [styles.btn, pressed && styles.pressed]}
  >
    {children}
  </Pressable>
);

/** 56 pt top bar (s58 / s60 / s61): round back, centred title, optional right button. */
export const StrengthTopBar = ({ title, right }: Props) => {
  // Android hardware back on a cold-linked screen would otherwise close the app.
  useColdBackFallback(() => router.replace("/(tabs)/you"));

  return (
    <View style={styles.bar}>
      <TopBarButton label="Go back" onPress={goBack}>
        <ChevronLeft size={22} color={color.onSurface} />
      </TopBarButton>
      <Text style={styles.title} accessibilityRole="header">
        {title}
      </Text>
      {right ?? <View style={styles.spacer} />}
    </View>
  );
};

const styles = StyleSheet.create({
  bar: {
    height: 56,
    paddingHorizontal: space.margin,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  btn: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    backgroundColor: color.surfaceContainerHigh,
    alignItems: "center",
    justifyContent: "center",
  },
  pressed: { transform: [{ scale: 0.95 }] },
  title: {
    fontFamily: font.headlineSemi,
    fontSize: type.headlineSm.size,
    lineHeight: type.headlineSm.line,
    color: color.onSurface,
  },
  spacer: { width: 40 },
});
