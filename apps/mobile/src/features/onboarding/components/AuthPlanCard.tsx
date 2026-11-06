import { Check } from "lucide-react-native";
import { StyleSheet, Text, View } from "react-native";

import { brandChrome } from "@/content/onboarding-v3/brand";
import { color, font, radius, space, type } from "@/theme/tokens";

type AuthPlanCardProps = {
  /** "Lose fat · 4 days" (from the user's answers). */
  readonly title: string;
};

/** S14c plan card: `YOUR PLAN` eyebrow, goal · days, lime check. */
export const AuthPlanCard = ({ title }: AuthPlanCardProps) => (
  <View accessibilityRole="summary" style={styles.card}>
    <View style={styles.copy}>
      <Text style={styles.eyebrow}>{brandChrome.auth.planEyebrow}</Text>
      <Text numberOfLines={1} style={styles.title}>
        {title}
      </Text>
    </View>
    <View style={styles.check} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Check color={color.onPrimaryFixed} size={20} strokeWidth={3} />
    </View>
  </View>
);

const styles = StyleSheet.create({
  card: {
    height: 88,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: space.md,
    padding: space.lg,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: color.surfaceContainerHigh,
    backgroundColor: color.surfaceContainerLow,
  },
  copy: { flex: 1 },
  eyebrow: {
    fontFamily: font.labelBold,
    fontSize: type.labelCaps.size,
    lineHeight: type.labelCaps.line,
    letterSpacing: type.labelCaps.tracking * type.labelCaps.size,
    color: color.outline,
  },
  title: {
    marginTop: space.xs,
    fontFamily: font.headlineSemi,
    fontSize: type.headlineSm.size,
    lineHeight: type.headlineSm.line,
    color: color.onSurface,
  },
  check: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: color.primaryFixed,
  },
});
