import { StyleSheet, View } from "react-native";

import { onboardingCopy } from "@/content/onboarding";
import { PersonCutout } from "@/features/person/PersonCutout";
import { grid } from "@/theme/r5";
import { Card, Txt, cardInk } from "@/ui/kit";

const ink = cardInk("lime");

type Props = {
  /** Short phone (iPhone SE): smaller cutout and headline so the plans stay on screen. */
  readonly short: boolean;
};

/**
 * Paywall hero (r5 spec §8): lime card, the approved promise in heavy type, athlete cutout
 * standing on the card's bottom edge. No photo, no scrim, no chip: the headline is the one job.
 * Motion comes from the screen's entrance; nothing loops on a purchase screen.
 */
export const PaywallHero = ({ short }: Props) => (
  <Card tone="lime" size="hero" style={[styles.card, short ? styles.cardShort : null]}>
    <View style={styles.copy}>
      <Txt role={short ? "heading" : "title"} header color={ink.strong}>
        {onboardingCopy.paywall.heroTitle}
      </Txt>
    </View>
    <PersonCutout name="curl" size={short ? 88 : 152} decorative={false} style={styles.cutout} />
  </Card>
);

const styles = StyleSheet.create({
  // No bottom padding: the athlete stands on the card edge and the card clips the feet line.
  card: { flexDirection: "row", alignItems: "flex-end", gap: grid.x2, paddingBottom: 0 },
  cardShort: { paddingTop: grid.x3 },
  copy: { minWidth: 0, flex: 1, alignSelf: "center", paddingBottom: grid.x5 },
  cutout: { marginRight: -grid.x2 },
});
