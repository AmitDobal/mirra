import { StyleSheet, View } from "react-native";

import { profileCopy } from "@/content/profile";
import { creditsPool, type CreditsSnapshot } from "@/lib/api/credits";
import { grid } from "@/theme/r5";
import { Card, Ring, Txt } from "@/ui/kit";
import { DUR } from "@/ui/motion/motion-tokens";

import { creditsView } from "./you-view";

type Props = {
  readonly credits: CreditsSnapshot | null;
  /** Existing refresh alert, or the AI limit sheet when out of credits. */
  readonly onPress: () => void;
};

/**
 * AI credits row: a ring that fills once to the share left this month, the count inside it,
 * and the reset date. Before the first load the ring is empty and the line says what to do.
 */
export const CreditsTile = ({ credits, onPress }: Props) => {
  const v = creditsView(credits, credits ? creditsPool(credits) : 0);
  const title = profileCopy.you.credits;
  return (
    <Card onPress={onPress} accessibilityLabel={credits ? `${title}: ${v.value} left. ${v.sub}` : `${title}. ${v.sub}`}>
      <View style={styles.row}>
        <Ring value={v.pct} target={100} size={56} stroke={6} tone="lilac" delayMs={DUR.enter}>
          {credits ? (
            <Txt role="buttonSm" numberOfLines={1} fit>
              {v.value}
            </Txt>
          ) : null}
        </Ring>
        <View style={styles.copy}>
          <Txt role="subhead" numberOfLines={1}>
            {title}
          </Txt>
          <Txt role="bodySm" ink={v.exhausted ? "danger" : "muted"} numberOfLines={1}>
            {v.sub}
          </Txt>
        </View>
      </View>
    </Card>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: grid.x4 },
  copy: { minWidth: 0, flex: 1, gap: 2 },
});
