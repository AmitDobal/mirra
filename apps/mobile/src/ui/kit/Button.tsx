import type { ReactNode } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";
import Animated from "react-native-reanimated";

import { layout, radii, text, tone } from "@/theme/r5";
import { usePressScale } from "@/ui/motion/micro";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "ink" | "inkSoft";
export type ButtonSize = "lg" | "md";

type Props = {
  readonly label: string;
  readonly onPress: () => void;
  /** primary = lime (one per screen). secondary = raised dark. ghost = text only. ink / inkSoft = primary / secondary on a lime card. */
  readonly variant?: ButtonVariant;
  /** lg = 56 pt sticky CTA. md = 48 pt in-card button. */
  readonly size?: ButtonSize;
  readonly icon?: ReactNode;
  readonly iconLeading?: boolean;
  readonly loading?: boolean;
  readonly disabled?: boolean;
  /** Hug the label instead of filling the row. */
  readonly inline?: boolean;
  readonly accessibilityLabel?: string;
  readonly accessibilityHint?: string;
  readonly style?: StyleProp<ViewStyle>;
};

const SKIN: Record<ButtonVariant, { readonly bg: string; readonly fg: string }> = {
  primary: { bg: tone.accent, fg: tone.onAccent },
  secondary: { bg: tone.cardRaised, fg: tone.text },
  ghost: { bg: "transparent", fg: tone.textMuted },
  ink: { bg: tone.onAccent, fg: tone.accent },
  inkSoft: { bg: tone.hairlineInk, fg: tone.onAccent },
};

/** Foreground colour for icons passed to a button of this variant. */
export const buttonInk = (variant: ButtonVariant): string => SKIN[variant].fg;

/**
 * The one button (spec r5-revamp §4.1). Pill, 56 or 48 pt, 16 pt bold label, press scale
 * 0.97 with a light haptic. Loading keeps the label and width (no layout jump) and blocks taps.
 */
export const Button = ({
  label,
  onPress,
  variant = "primary",
  size = "lg",
  icon,
  iconLeading = false,
  loading = false,
  disabled = false,
  inline = false,
  accessibilityLabel,
  accessibilityHint,
  style,
}: Props) => {
  const { style: scale, onPressIn, onPressOut } = usePressScale();
  const skin = SKIN[variant];
  const blocked = disabled || loading;
  const glyph = loading ? <ActivityIndicator size="small" color={skin.fg} /> : icon;

  return (
    <Animated.View style={[inline ? styles.inline : styles.block, scale, style]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel ?? label}
        accessibilityHint={accessibilityHint}
        accessibilityState={{ disabled: blocked, busy: loading }}
        disabled={blocked}
        onPress={onPress}
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        style={[
          styles.base,
          size === "lg" ? styles.lg : styles.md,
          { backgroundColor: skin.bg },
          disabled ? styles.disabled : null,
        ]}
      >
        {glyph && iconLeading ? <View>{glyph}</View> : null}
        <Text numberOfLines={1} style={[size === "lg" ? text.button : text.buttonSm, styles.label, { color: skin.fg }]}>
          {label}
        </Text>
        {glyph && !iconLeading ? <View>{glyph}</View> : null}
      </Pressable>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  block: { alignSelf: "stretch" },
  inline: { alignSelf: "flex-start" },
  base: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: radii.pill,
  },
  lg: { height: layout.cta, paddingHorizontal: 24 },
  md: { height: layout.control, paddingHorizontal: 20 },
  disabled: { opacity: 0.4 },
  label: { flexShrink: 1 },
});
