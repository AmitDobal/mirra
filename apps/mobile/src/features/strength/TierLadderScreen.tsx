import { useCallback, useState } from "react";
import { StyleSheet, View } from "react-native";
import Animated from "react-native-reanimated";

import { strengthCopy } from "@/content/strength";
import { TierBadge } from "@/features/strength-ui";
import { grid, layout } from "@/theme/r5";
import { Card, Enter, ProgressFill, Screen, Txt } from "@/ui/kit";
import { useCheckPop } from "@/ui/motion/micro";
import { DUR } from "@/ui/motion/motion-tokens";
import { InfoButton } from "@/ui/visual/InfoButton";

import { useStrength } from "./strength-store";
import { StrengthTopBar } from "./StrengthTopBar";
import { ladderRows, overallView, type OverallView } from "./strength-view";
import { TierLadderRow } from "./TierLadderRow";

/** Top card: your tier in words with its badge (pops once when the data lands) and the bar to the next step. */
const CurrentTier = ({ view }: { readonly view: OverallView | null }) => {
  const ranked = view?.kind === "ranked";
  const pop = useCheckPop(ranked);
  const title = ranked ? view.title : strengthCopy.ladderEmpty;
  return (
    <Card tone="raised" size="hero">
      <View accessible accessibilityRole="text" accessibilityLabel={`${strengthCopy.yourTier}: ${title}${ranked && view.line ? `. ${view.line}` : ""}`} style={styles.current}>
        <Animated.View style={pop}>
          <TierBadge tier={view?.place?.tier ?? null} division={view?.place?.division ?? null} size="lg" pt={72} />
        </Animated.View>
        <View style={styles.copy}>
          <Txt role="label">{strengthCopy.yourTier}</Txt>
          <Txt role="heading" numberOfLines={2}>
            {title}
          </Txt>
          {ranked && view.line ? (
            <Txt role="bodySm" ink="accent" numberOfLines={1}>
              {view.line}
            </Txt>
          ) : null}
        </View>
      </View>
      {ranked ? (
        <View style={styles.bar}>
          <ProgressFill value={view.pct} target={100} delayMs={DUR.enter} />
        </View>
      ) : null}
    </Card>
  );
};

/**
 * Tier ladder (spec r5-revamp §8): "What comes next?". Your tier card first, one line that
 * explains the three steps in words (the old card showed three identical gold badges, audit
 * P-05), then Legendary → Iron. Read-only: no action on this screen.
 */
export const TierLadderScreen = () => {
  const { data, refresh } = useStrength();
  const [refreshing, setRefreshing] = useState(false);
  const rows = ladderRows(data?.overall ?? null);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await refresh();
    } finally {
      setRefreshing(false);
    }
  }, [refresh]);

  return (
    <Screen refreshing={refreshing} onRefresh={onRefresh} header={<StrengthTopBar title={strengthCopy.ladderHeader} />}>
      <View style={styles.sections}>
        <Enter index={0}>
          <CurrentTier view={data ? overallView(data) : null} />
        </Enter>
        <Enter index={1}>
          <View style={styles.line}>
            <Txt role="bodySm" ink="muted" style={styles.flex}>
              {strengthCopy.divisions}
            </Txt>
            <InfoButton text={strengthCopy.ladderInfo} accessibilityLabel="Tier rules" />
          </View>
        </Enter>
        <Enter index={2}>
          <Card>
            {rows.map((row, i) => (
              <TierLadderRow key={row.tier} row={row} first={i === 0 || rows[i - 1]?.state === "current"} />
            ))}
          </Card>
        </Enter>
      </View>
    </Screen>
  );
};

const styles = StyleSheet.create({
  sections: { gap: layout.section },
  current: { flexDirection: "row", alignItems: "center", gap: grid.x4 },
  copy: { minWidth: 0, flex: 1, gap: grid.x1 },
  bar: { marginTop: grid.x4 },
  line: { minHeight: layout.tapMin, flexDirection: "row", alignItems: "center", gap: grid.x3 },
  flex: { minWidth: 0, flex: 1 },
});
