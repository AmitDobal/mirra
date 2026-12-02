import { Pressable, StyleSheet, Text } from "react-native";
import Svg, { Path } from "react-native-svg";

import { color, font, radius, type } from "@/theme/tokens";

import { AppleGlyph } from "./AuthGlyphs";

type Provider = "apple" | "google";

type AuthProviderButtonProps = {
  readonly provider: Provider;
  readonly label: string;
  readonly onPress: () => void;
  readonly disabled?: boolean;
};

/** Stitch s14c monochrome "G" (on-surface). */
const GoogleMono = () => (
  <Svg width={16} height={16} viewBox="0 0 24 24" accessibilityElementsHidden>
    <Path
      fill={color.onSurface}
      d="M12.48 10.92v3.28h7.84c-.24 1.84-.853 3.187-1.787 4.133-1.147 1.147-2.933 2.4-6.053 2.4-4.827 0-8.6-3.893-8.6-8.72s3.773-8.72 8.6-8.72c2.6 0 4.507 1.027 5.907 2.347l2.307-2.307C18.747 1.44 16.067 0 12.48 0 5.867 0 .307 5.387.307 12s5.56 12 12.173 12c3.573 0 6.267-1.173 8.373-3.36 2.16-2.16 2.84-5.213 2.84-7.667 0-.76-.053-1.467-.173-2.053H12.48z"
    />
  </Svg>
);

/** S14c sign-in pills (56 pt): Apple white on-surface, Google surface-container-high + outline. */
export const AuthProviderButton = ({ provider, label, onPress, disabled = false }: AuthProviderButtonProps) => {
  const apple = provider === "apple";
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        apple ? styles.apple : styles.google,
        { opacity: disabled ? 0.4 : pressed ? 0.9 : 1 },
      ]}
    >
      {apple ? <AppleGlyph size={20} fill={color.surface} /> : <GoogleMono />}
      <Text style={[styles.label, apple ? styles.appleLabel : styles.googleLabel]}>{label}</Text>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  base: {
    height: 56,
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: radius.full,
  },
  apple: { backgroundColor: color.onSurface },
  google: {
    backgroundColor: color.surfaceContainerHigh,
    borderWidth: 1,
    borderColor: color.outlineVariant,
  },
  label: {
    fontFamily: font.label,
    fontSize: type.labelLg.size,
    lineHeight: type.labelLg.line,
  },
  appleLabel: { color: color.surface },
  googleLabel: { color: color.onSurface },
});
