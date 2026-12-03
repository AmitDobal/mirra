import { StyleSheet, View } from "react-native";
import Animated from "react-native-reanimated";

import { brandChrome, brandCopy } from "@/content/onboarding-v3/brand";
import { grid } from "@/theme/r5";
import { ProgressFill, Txt } from "@/ui/kit";
import { useDigitRoll } from "@/ui/motion/micro";

import type { GenProgress } from "../motion/generating-progress";

type GeneratingStatusProps = {
  /** Goal-specific status for the current job phase (≤6 words). */
  readonly line: string;
  readonly progress: GenProgress;
};

const TRACK_W = 200;

/**
 * Generating copy (r5 spec §7.3): the headline, the status line that rolls in on each real
 * job phase, and the bar that fills with it. The text swaps at once; only its rise and fade
 * animate, so a busy thread can never leave the line blank.
 */
export const GeneratingStatus = ({ line, progress }: GeneratingStatusProps) => {
  const roll = useDigitRoll(line);
  return (
    <View style={styles.root}>
      <Txt role="title" header center>
        {brandCopy.generating.bubble}
      </Txt>
      <Animated.View style={roll} accessibilityLiveRegion="polite">
        <Txt role="body" ink="muted" center numberOfLines={1}>
          {line}
        </Txt>
      </Animated.View>
      <View style={styles.track}>
        <ProgressFill
          value={progress.percent}
          target={100}
          accessibilityLabel={brandChrome.generating.progressLabel}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { alignSelf: "stretch", alignItems: "center", gap: grid.x2 },
  track: { width: TRACK_W, marginTop: grid.x4 },
});
