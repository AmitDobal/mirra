import { RotateCw, X } from "lucide-react-native";
import type { ReactNode } from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { RESULT } from "@/content/meal-snap";
import { sx } from "@/theme/sx";
import { color, radius } from "@/theme/tokens";

import { MEAL_PHOTO } from "../parts/meal-photo";
import { PhotoScrim } from "./PhotoScrim";
import type { ConfidenceLevel } from "./result-model";

/** s53 hero is 260 pt including a 44 pt status bar; taller notches add their extra inset. */
const HERO_BELOW_STATUS = 216;

type Props = {
  readonly photoUri: string | null;
  readonly name: string;
  readonly level: ConfidenceLevel;
  readonly onClose: () => void;
  readonly onRetake: () => void;
};

const RoundButton = ({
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
    onPress={onPress}
    hitSlop={8}
    style={sx("h-10 w-10 items-center justify-center rounded-full bg-surface-container-high/80")}
  >
    {children}
  </Pressable>
);

/** 3 dots + `Sure` / `Unsure` / `Guess`. */
const ConfidenceChip = ({ level }: { readonly level: ConfidenceLevel }) => (
  <View
    accessible
    accessibilityLabel={`Confidence: ${level.label}`}
    style={sx("flex-row items-center gap-1.5 rounded-full bg-surface-container-high px-[10px] py-1")}
  >
    <View style={sx("flex-row items-center gap-1")}>
      {[1, 2, 3].map((n) => (
        <View
          key={n}
          style={[styles.dot, { backgroundColor: n <= level.dots ? color.primaryFixed : color.surfaceContainerHighest }]}
        />
      ))}
    </View>
    <Text style={sx("font-label-md text-label-md text-on-surface")}>{level.label}</Text>
  </View>
);

/** s53 photo hero: user's photo (or the neutral plate), close + retake, name + confidence chip. */
export const ResultHero = ({ photoUri, name, level, onClose, onRetake }: Props) => {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.hero, { height: HERO_BELOW_STATUS + Math.max(insets.top, 44) }]}>
      <Image
        source={photoUri ? { uri: photoUri } : MEAL_PHOTO}
        style={StyleSheet.absoluteFill}
        resizeMode="cover"
        accessibilityIgnoresInvertColors
      />
      <PhotoScrim variant="hero" />
      <View style={[styles.controls, { top: insets.top + 4 }]}>
        <RoundButton label={RESULT.close} onPress={onClose}>
          <X size={20} color={color.onSurface} />
        </RoundButton>
        <RoundButton label={photoUri ? RESULT.retake : RESULT.rewrite} onPress={onRetake}>
          <RotateCw size={20} color={color.onSurface} />
        </RoundButton>
      </View>
      <View style={styles.bottom}>
        <Text
          accessibilityRole="header"
          numberOfLines={2}
          style={[sx("font-headline-lg text-headline-lg text-on-surface"), styles.name]}
        >
          {name}
        </Text>
        <ConfidenceChip level={level} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  hero: {
    width: "100%",
    overflow: "hidden",
    borderBottomLeftRadius: radius.lg,
    borderBottomRightRadius: radius.lg,
    backgroundColor: color.surfaceContainerLow,
  },
  controls: {
    position: "absolute",
    left: 20,
    right: 20,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  bottom: {
    position: "absolute",
    left: 20,
    right: 20,
    bottom: 16,
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    gap: 12,
  },
  name: { flexShrink: 1 },
  dot: { width: 6, height: 6, borderRadius: 3 },
});
