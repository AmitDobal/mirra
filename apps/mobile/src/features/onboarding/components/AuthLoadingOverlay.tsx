import { Modal, StyleSheet, View } from "react-native";

import { onboardingCopy } from "@/content/onboarding";
import { grid, layout, radii, tone } from "@/theme/r5";
import { Txt, Volt } from "@/ui/kit";

type Props = {
  readonly visible: boolean;
  /** Provider-specific line; defaults to the Google copy. */
  readonly body?: string;
};

const CARD_MAX = 330;

/**
 * Blocking scrim while Google / Apple sign-in runs: Volt thinks (breathing; still under
 * reduced motion) over the title and one line. A transparent `Modal` swallows every touch and
 * the Android back button (`onRequestClose` is a no-op), so the user stays on the auth screen
 * until the flow returns.
 */
export const AuthLoadingOverlay = ({ visible, body }: Props) => {
  const c = onboardingCopy.auth;
  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent onRequestClose={() => undefined}>
      <View accessibilityViewIsModal accessibilityLiveRegion="polite" style={styles.scrim}>
        <View style={styles.card}>
          <Volt pose="think" size={96} paused={!visible} />
          <Txt role="heading" center>
            {c.loadingTitle}
          </Txt>
          <Txt role="bodySm" ink="muted" center>
            {body ?? c.loadingBody}
          </Txt>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  scrim: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: layout.margin,
    backgroundColor: tone.scrim,
  },
  card: {
    alignSelf: "stretch",
    maxWidth: CARD_MAX,
    alignItems: "center",
    gap: grid.x2,
    borderRadius: radii.sheet,
    backgroundColor: tone.cardRaised,
    padding: grid.x8,
  },
});
