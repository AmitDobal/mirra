import { Check, Lock } from "lucide-react-native";
import { StyleSheet, View } from "react-native";
import Animated from "react-native-reanimated";

import { rankCopy } from "@/content/rank";
import { useSeenPop } from "@/features/strength-ui/use-seen-pop";
import { grid, radii, tone } from "@/theme/r5";
import { Card, Txt } from "@/ui/kit";

import { RankGlyph } from "./RankGlyph";
import type { RankNode } from "./rank-meta";

const NODE = 44;
const SLOT = 52;
const SEEN_KEY = "mirra.rank_earned_seen";

const asPct = (v: number): `${number}%` => `${v}%`;

const NodeDot = ({ node }: { readonly node: RankNode }) => {
  if (node.state === "done") {
    return (
      <View style={[styles.node, styles.done]}>
        <Check size={20} strokeWidth={3} color={tone.onAccent} />
      </View>
    );
  }
  if (node.state === "current") {
    return (
      <View style={[styles.node, styles.current]}>
        <RankGlyph icon={node.icon} size={22} tint={tone.text} />
      </View>
    );
  }
  return (
    <View style={[styles.node, styles.locked]}>
      <Lock size={18} color={tone.textMuted} />
    </View>
  );
};

type Props = {
  readonly nodes: readonly RankNode[];
  /** Earned rank level; the current node pops once when it climbed since the last visit. */
  readonly earnedLevel: number;
  /** Runs with that pop (a rank was unlocked since the last visit). */
  readonly onUnlock?: () => void;
};

/**
 * Five ranks in a row: check = passed, lime ring = yours, lock = ahead, days under each.
 * The connecting line is the card's own drawing layer, behind the nodes.
 */
export const RankPath = ({ nodes, earnedLevel, onUnlock }: Props) => {
  const pulse = useSeenPop(SEEN_KEY, nodes.length > 0 ? earnedLevel : null, onUnlock);
  const n = nodes.length;
  const reached = nodes.reduce((last, node, i) => (node.state === "locked" ? last : i), -1);
  const inset = asPct(n > 0 ? 50 / n : 0);
  const limePct = asPct(n > 1 && reached > 0 ? (reached / (n - 1)) * 100 : 0);

  return (
    <Card>
      <View style={styles.row}>
        <View pointerEvents="none" style={[styles.line, { left: inset, right: inset }]}>
          <View style={[styles.lime, { width: limePct }]} />
        </View>
        {nodes.map((node) => (
          <View
            key={node.id}
            accessible
            accessibilityRole="text"
            accessibilityLabel={`${node.title}, ${node.days} days, ${node.state === "locked" ? "locked" : "earned"}`}
            style={styles.cell}
          >
            <View style={styles.slot}>
              {node.state === "current" ? (
                <Animated.View style={pulse}>
                  <NodeDot node={node} />
                </Animated.View>
              ) : (
                <NodeDot node={node} />
              )}
            </View>
            <Txt role="buttonSm" ink={node.state === "locked" ? "body" : "strong"} center fit>
              {node.title}
            </Txt>
            <Txt role="caption" center numberOfLines={1}>
              {rankCopy.nodeDays(node.days)}
            </Txt>
          </View>
        ))}
      </View>
    </Card>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "flex-start" },
  cell: { minWidth: 0, flex: 1, alignItems: "center", gap: grid.x1 },
  slot: { height: SLOT, alignItems: "center", justifyContent: "center" },
  line: { position: "absolute", top: SLOT / 2 - 1, height: 2, backgroundColor: tone.field },
  lime: { height: 2, backgroundColor: tone.accent },
  node: { width: NODE, height: NODE, alignItems: "center", justifyContent: "center", borderRadius: radii.pill },
  done: { backgroundColor: tone.accent },
  current: { borderWidth: 3, borderColor: tone.accent, backgroundColor: tone.card },
  locked: { backgroundColor: tone.cardRaised },
});
