import { router } from "expo-router";
import type { ReactNode } from "react";
import { Pressable, StyleSheet } from "react-native";
import Svg, { Path, Rect } from "react-native-svg";

import { layout, radii, tone } from "@/theme/r5";
import { ScreenHeader } from "@/ui/kit";
import { useColdBackFallback } from "@/ui/nav/use-cold-back";

type Props = {
  readonly title: string;
  /** One trailing 44 pt control (ladder, share). */
  readonly right?: ReactNode;
};

/** Back with no history (cold deep link) → You tab, never an app exit / onboarding. */
const goBack = () => {
  if (router.canGoBack()) router.back();
  else router.replace("/(tabs)/you");
};

/** `stairs` glyph (no lucide equivalent): framed steps. */
export const StairsIcon = ({ size = 20 }: { readonly size?: number }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Rect x={3.5} y={3.5} width={17} height={17} rx={2.5} stroke={tone.text} strokeWidth={2} />
    <Path d="M7.5 16.5h3v-3h3v-3h3v-3" stroke={tone.text} strokeWidth={2} strokeLinejoin="round" />
  </Svg>
);

type ButtonProps = { readonly label: string; readonly onPress: () => void; readonly children: ReactNode };

/** 44 pt round icon button for the header's trailing slot. */
export const TopBarButton = ({ label, onPress, children }: ButtonProps) => (
  <Pressable
    accessibilityRole="button"
    accessibilityLabel={label}
    onPress={onPress}
    style={({ pressed }) => [styles.btn, pressed ? styles.pressed : null]}
  >
    {children}
  </Pressable>
);

/** Header for Strength, Tiers and Rank: the kit `ScreenHeader` plus the cold-link back fallback. */
export const StrengthTopBar = ({ title, right }: Props) => {
  // Android hardware back on a cold-linked screen would otherwise close the app.
  useColdBackFallback(() => router.replace("/(tabs)/you"));
  return <ScreenHeader title={title} onBack={goBack} backLabel="Go back" trailing={right} />;
};

const styles = StyleSheet.create({
  btn: {
    width: layout.tapMin,
    height: layout.tapMin,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.pill,
    backgroundColor: tone.cardRaised,
  },
  pressed: { opacity: 0.7 },
});
