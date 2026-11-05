import { Star } from "lucide-react-native";
import { StyleSheet, Text, View } from "react-native";
import Animated from "react-native-reanimated";

import { onboardingCopy } from "@/content/onboarding";
import { color, font, radius, space, sx, type } from "@/theme";
import { entrance } from "@/ui/motion";

type WelcomeStepsProps = {
  readonly reducedMotion: boolean;
};

/** S02d middle: lavender Plan / Check-in / Rebuild card and the social-proof row. */
export const WelcomeSteps = ({ reducedMotion }: WelcomeStepsProps) => {
  const c = onboardingCopy.welcome;

  return (
    <>
      <Animated.View entering={entrance(4, reducedMotion)} style={styles.card}>
        {c.steps.map((step) => (
          <View key={step.num} style={[styles.row, sx("bg-on-secondary-fixed/8")]}>
            <View style={styles.rowLead}>
              <View style={styles.num}>
                <Text style={styles.numText}>{step.num}</Text>
              </View>
              <Text style={styles.label}>{step.label}</Text>
            </View>
            <Text style={[styles.detail, sx("text-on-secondary-fixed/70")]} numberOfLines={1}>
              {step.detail}
            </Text>
          </View>
        ))}
      </Animated.View>
      <Animated.View entering={entrance(5, reducedMotion)} style={styles.social}>
        <Text style={styles.socialCopy}>{c.socialProof}</Text>
        <View style={styles.rating}>
          <Star size={14} color={color.primaryContainer} fill={color.primaryContainer} strokeWidth={0} />
          <Text style={styles.ratingText}>{c.rating}</Text>
        </View>
      </Animated.View>
    </>
  );
};

const styles = StyleSheet.create({
  card: {
    marginTop: space.lg,
    padding: space.md,
    gap: space.sm,
    borderRadius: radius.DEFAULT,
    backgroundColor: color.secondary,
  },
  row: {
    height: 44,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 12,
    borderRadius: radius.DEFAULT,
  },
  rowLead: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  num: {
    height: 24,
    paddingHorizontal: space.sm,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.full,
    backgroundColor: color.onSecondaryFixed,
  },
  numText: {
    fontFamily: font.label,
    fontSize: type.labelMd.size,
    lineHeight: type.labelMd.line,
    color: color.primary,
  },
  label: {
    fontFamily: font.headlineSemi,
    fontSize: type.headlineSm.size,
    lineHeight: type.headlineSm.line,
    color: color.onSecondaryFixed,
  },
  detail: {
    flexShrink: 1,
    marginLeft: space.sm,
    fontFamily: font.bodyMedium,
    fontSize: type.bodySm.size,
    lineHeight: type.bodySm.line,
  },
  social: {
    marginTop: space.md,
    paddingHorizontal: space.xs,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  socialCopy: {
    fontFamily: font.bodyMedium,
    fontSize: type.bodySm.size,
    lineHeight: type.bodySm.line,
    color: color.onSurfaceVariant,
  },
  rating: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  ratingText: {
    fontFamily: font.label,
    fontSize: type.bodySm.size,
    lineHeight: type.bodySm.line,
    color: color.onSurface,
  },
});
