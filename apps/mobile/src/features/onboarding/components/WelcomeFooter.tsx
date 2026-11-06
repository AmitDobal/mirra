import { Pressable, StyleSheet, Text, View } from "react-native";

import { brandCopy } from "@/content/onboarding-v3/brand";
import { color, font, radius, space, type } from "@/theme/tokens";

type WelcomeFooterProps = {
  readonly onContinue: () => void;
  readonly onAccount: () => void;
};

/** S02e sticky footer: lime `Let's go` pill, `I have an account` link 12 pt below. */
export const WelcomeFooter = ({ onContinue, onAccount }: WelcomeFooterProps) => {
  const [cta, account] = brandCopy.welcome.buttons;
  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={cta}
        onPress={onContinue}
        style={({ pressed }) => [styles.cta, pressed ? styles.pressed : null]}
      >
        <Text style={styles.ctaText}>{cta}</Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={account}
        onPress={onAccount}
        hitSlop={8}
        style={({ pressed }) => [styles.link, pressed ? styles.linkPressed : null]}
      >
        <Text style={styles.linkText}>{account}</Text>
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  cta: {
    height: 56,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.full,
    backgroundColor: color.primaryFixed,
  },
  pressed: { transform: [{ scale: 0.97 }] },
  ctaText: {
    fontFamily: font.label,
    fontSize: type.labelLg.size,
    lineHeight: type.labelLg.line,
    letterSpacing: type.labelLg.tracking * type.labelLg.size,
    color: color.onPrimaryFixed,
  },
  link: {
    marginTop: space.md - 4,
    marginBottom: space.sm,
    alignSelf: "center",
    paddingVertical: space.xs,
  },
  linkPressed: { opacity: 0.75 },
  linkText: {
    fontFamily: font.label,
    fontSize: type.labelMd.size,
    lineHeight: type.labelMd.line,
    letterSpacing: type.labelMd.tracking * type.labelMd.size,
    color: color.onSurfaceVariant,
  },
});
