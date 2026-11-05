import { Pressable, StyleSheet, Text } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

import { onboardingCopy } from "@/content/onboarding";
import { color, font, radius, space, type } from "@/theme/tokens";
import { ENTRANCE } from "@/ui/motion";

type WelcomeFooterProps = {
  readonly reducedMotion: boolean;
  readonly onContinue: () => void;
  readonly onAccount: () => void;
};

/** Footer lands after the content cascade (6 × 30 ms stagger). */
const FOOTER_DELAY_MS = ENTRANCE.maxItems * ENTRANCE.staggerMs;

/** S02d sticky footer: lime Continue pill + "I already have an account" ghost link. */
export const WelcomeFooter = ({ reducedMotion, onContinue, onAccount }: WelcomeFooterProps) => {
  const c = onboardingCopy.welcome;
  const entering = reducedMotion
    ? undefined
    : FadeInDown.duration(ENTRANCE.durationMs).delay(FOOTER_DELAY_MS);

  return (
    <Animated.View entering={entering}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={c.continue}
        onPress={onContinue}
        style={({ pressed }) => [styles.cta, pressed ? styles.pressed : null]}
      >
        <Text style={styles.ctaText}>{c.continue}</Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={c.haveAccount}
        onPress={onAccount}
        style={({ pressed }) => [styles.ghost, pressed ? styles.ghostPressed : null]}
      >
        <Text style={styles.ghostText}>{c.haveAccount}</Text>
      </Pressable>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  cta: {
    height: 56,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.full,
    backgroundColor: color.primaryContainer,
  },
  pressed: {
    transform: [{ scale: 0.98 }],
  },
  ctaText: {
    fontFamily: font.labelBold,
    fontSize: type.bodyLg.size,
    lineHeight: type.bodyLg.line,
    color: color.onPrimaryFixed,
  },
  ghost: {
    marginTop: space.md - 4,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  ghostPressed: {
    opacity: 0.75,
  },
  ghostText: {
    fontFamily: font.label,
    fontSize: type.bodyMd.size,
    lineHeight: type.bodyMd.line,
    color: color.onSurfaceVariant,
  },
});
