import { StyleSheet, View } from "react-native";

import { grid } from "@/theme/r5";
import { Card, Ring, Tag, Txt, Volt } from "@/ui/kit";
import { DUR } from "@/ui/motion/motion-tokens";

import type { AiTileView } from "./you-view";

type Props = {
  readonly view: AiTileView;
  readonly onPress: () => void;
};

/**
 * You → AI tile (spec r6-discoverability §4). Pro: a lilac ring that fills once to the share
 * left this month, the count inside it, and `312 left · resets Jan 1`. Free or activating:
 * Volt in the ring's place, `AI coach`, one line, and a `Pro` tag. No number, no ring and no
 * reset date for a free account (a lone `0` read as "AI is broken").
 */
export const AiTile = ({ view, onPress }: Props) => (
  <Card onPress={onPress} accessibilityLabel={`${view.title}. ${view.line}${view.tag ? `. ${view.tag}` : ""}`}>
    <View style={styles.row}>
      {view.ring ? (
        <Ring value={view.ring.pct} target={100} size={56} stroke={6} tone="lilac" delayMs={DUR.enter}>
          {view.ring.value ? (
            <Txt role="buttonSm" numberOfLines={1} fit>
              {view.ring.value}
            </Txt>
          ) : null}
        </Ring>
      ) : (
        <View style={styles.volt}>
          <Volt pose="idle" size={48} paused />
        </View>
      )}
      <View style={styles.copy}>
        <Txt role="subhead" numberOfLines={1}>
          {view.title}
        </Txt>
        <Txt role="bodySm" ink={view.danger ? "danger" : "muted"} numberOfLines={1}>
          {view.line}
        </Txt>
      </View>
      {view.tag ? <Tag tone="lilac" label={view.tag} /> : null}
    </View>
  </Card>
);

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: grid.x4 },
  // Same 56 pt slot as the ring, so the copy starts at the same x in every state.
  volt: { width: 56, height: 56, alignItems: "center", justifyContent: "center" },
  copy: { minWidth: 0, flex: 1, gap: 2 },
});
