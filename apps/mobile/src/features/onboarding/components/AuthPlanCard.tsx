import { Check } from "lucide-react-native";
import { StyleSheet, View } from "react-native";

import { brandChrome } from "@/content/onboarding-v3/brand";
import { grid, radii, tone } from "@/theme/r5";
import { Card, Txt } from "@/ui/kit";

type AuthPlanCardProps = {
  /** "Lose fat · 4 days" (from the user's answers). */
  readonly title: string;
};

/** The plan the user is about to save: label, goal · days, lime check. */
export const AuthPlanCard = ({ title }: AuthPlanCardProps) => (
  <Card size="hero" style={styles.card}>
    <View accessible accessibilityRole="summary" style={styles.copy}>
      <Txt role="bodySm" ink="muted">
        {brandChrome.auth.planEyebrow}
      </Txt>
      <Txt role="heading" numberOfLines={1} fit>
        {title}
      </Txt>
    </View>
    <View style={styles.check} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Check color={tone.onAccent} size={20} strokeWidth={3} />
    </View>
  </Card>
);

const styles = StyleSheet.create({
  card: { alignSelf: "stretch", flexDirection: "row", alignItems: "center", gap: grid.x4 },
  copy: { flex: 1, gap: grid.x1 },
  check: {
    width: grid.x10,
    height: grid.x10,
    borderRadius: radii.pill,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: tone.accent,
  },
});
