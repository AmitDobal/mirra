import { StyleSheet, Text, View } from "react-native";

import { rankCopy } from "@/content/rank";
import { FlameIcon } from "@/features/today/FlameIcon";
import { text, tone } from "@/theme/r5";
import { Ring, Txt } from "@/ui/kit";
import { useCountUp } from "@/ui/motion/micro";

type Props = {
  readonly streak: number;
  /** Fill 0..100 toward the next rank. */
  readonly pct: number;
  readonly size?: number;
};

/**
 * Rank hero: the streak number counts up inside a lime ring that fills once toward the next
 * rank (both static with reduced motion). The crimson flame keeps its streak meaning.
 */
export const StreakRing = ({ streak, pct, size = 184 }: Props) => {
  const shown = useCountUp(streak);
  return (
    <View accessible accessibilityRole="text" accessibilityLabel={`${streak} ${rankCopy.dayStreak}`} style={styles.box}>
      <Ring value={pct} target={100} size={size} stroke={12}>
        <View style={styles.inner}>
          <FlameIcon size={36} lit={streak > 0} />
          <Text maxFontSizeMultiplier={1.3} style={[text.metricXl, styles.number]}>
            {shown}
          </Text>
          <Txt role="label">{rankCopy.dayStreak}</Txt>
        </View>
      </Ring>
    </View>
  );
};

const styles = StyleSheet.create({
  box: { alignItems: "center" },
  inner: { alignItems: "center" },
  number: { color: tone.text, fontVariant: ["tabular-nums"] },
});
