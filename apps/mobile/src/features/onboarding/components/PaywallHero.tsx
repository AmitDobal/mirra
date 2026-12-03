import { StyleSheet, View, useWindowDimensions } from "react-native";

import { onboardingCopy } from "@/content/onboarding";
import { grid } from "@/theme/r5";
import { Card, Cutout, Enter, Tag, Txt, cardInk } from "@/ui/kit";

const SHORT_SCREEN = 700;
const ink = cardInk("lime");

/**
 * Paywall hero (r5, spec docs/02-design/r5-revamp.md §8): lime card, dark tag, the promise
 * in display type, athlete cutout standing on the card's bottom edge. No photo, no scrim.
 * Short phones (iPhone SE) get a smaller cutout so the annual price stays above the fold
 * next to the sticky CTA (Guideline 3.1.2: price visible with the trial button).
 * Motion: rises in once with the screen; nothing loops on a purchase screen.
 */
export const PaywallHero = () => {
  const c = onboardingCopy.paywall;
  const short = useWindowDimensions().height < SHORT_SCREEN;
  const size = short ? 112 : 168;
  return (
    <Enter index={0}>
      <Card tone="lime" size="hero" style={styles.card}>
        <View style={styles.copy}>
          <Tag tone="ink" label={c.heroChip} />
          <Txt role={short ? "heading" : "title"} header color={ink.strong}>
            {c.heroTitle}
          </Txt>
        </View>
        <Cutout name="curl" size={size} decorative={false} style={styles.cutout} />
      </Card>
    </Enter>
  );
};

const styles = StyleSheet.create({
  // No bottom padding: the athlete stands on the card edge and the card clips the feet line.
  card: { flexDirection: "row", alignItems: "flex-end", gap: grid.x2, paddingBottom: 0 },
  copy: { minWidth: 0, flex: 1, gap: grid.x3, paddingBottom: grid.x5 },
  cutout: { marginRight: -grid.x2 },
});
