import { Pressable, StyleSheet } from "react-native";
import Animated from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";

import { grid, layout, radii, tone } from "@/theme/r5";
import { Txt } from "@/ui/kit";
import { usePressScale } from "@/ui/motion/micro";

import { AppleGlyph } from "./AuthGlyphs";

type Provider = "apple" | "google";

type AuthProviderButtonProps = {
  readonly provider: Provider;
  readonly label: string;
  readonly onPress: () => void;
  readonly disabled?: boolean;
};

/** Monochrome "G" in the label ink. */
const GoogleMono = () => (
  <Svg width={16} height={16} viewBox="0 0 24 24" accessibilityElementsHidden>
    <Path
      fill={tone.text}
      d="M12.48 10.92v3.28h7.84c-.24 1.84-.853 3.187-1.787 4.133-1.147 1.147-2.933 2.4-6.053 2.4-4.827 0-8.6-3.893-8.6-8.72s3.773-8.72 8.6-8.72c2.6 0 4.507 1.027 5.907 2.347l2.307-2.307C18.747 1.44 16.067 0 12.48 0 5.867 0 .307 5.387.307 12s5.56 12 12.173 12c3.573 0 6.267-1.173 8.373-3.36 2.16-2.16 2.84-5.213 2.84-7.667 0-.76-.053-1.467-.173-2.053H12.48z"
    />
  </Svg>
);

/**
 * Sign-in pills (56 pt): Apple is the white primary (Apple HIG), Google the dark secondary.
 * Same press scale as the kit `Button`.
 */
export const AuthProviderButton = ({ provider, label, onPress, disabled = false }: AuthProviderButtonProps) => {
  const apple = provider === "apple";
  const { style: scale, onPressIn, onPressOut } = usePressScale();
  return (
    <Animated.View style={[styles.block, scale]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={onPress}
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        style={[styles.base, apple ? styles.apple : styles.google, disabled ? styles.disabled : null]}
      >
        {apple ? <AppleGlyph size={20} fill={tone.canvas} /> : <GoogleMono />}
        <Txt role="button" color={apple ? tone.canvas : tone.text}>
          {label}
        </Txt>
      </Pressable>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  block: { alignSelf: "stretch" },
  base: {
    height: layout.cta,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: grid.x2,
    borderRadius: radii.pill,
  },
  apple: { backgroundColor: tone.text },
  google: { backgroundColor: tone.cardRaised },
  disabled: { opacity: 0.4 },
});
