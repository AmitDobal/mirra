import { Check, Lock } from "lucide-react-native";
import { StyleSheet, Text, View } from "react-native";
import Animated from "react-native-reanimated";

import { rankCopy } from "@/content/rank";
import { useSeenPop } from "@/features/strength-ui/use-seen-pop";
import { color, font, radius, space } from "@/theme/tokens";

import { RankGlyph } from "./RankGlyph";
import type { RankNode } from "./rank-meta";

const NODE = 44;
const CURRENT = 52;
const SEEN_KEY = "mirra.rank_earned_seen";

const asPct = (v: number): `${number}%` => `${v}%`;

const NodeDot = ({ node }: { readonly node: RankNode }) => {
  if (node.state === "done") {
    return (
      <View style={[styles.node, styles.done]}>
        <Check size={20} strokeWidth={3} color={color.onPrimaryFixed} />
      </View>
    );
  }
  if (node.state === "current") {
    return (
      <View style={[styles.node, styles.current]}>
        <RankGlyph icon={node.icon} size={22} tint={color.onSurface} />
      </View>
    );
  }
  return (
    <View style={[styles.node, styles.locked]}>
      <Lock size={18} color={color.onSurfaceVariant} />
    </View>
  );
};

type Props = {
  readonly nodes: readonly RankNode[];
  /** Earned tier level; the current node pulses once when it climbed since the last visit. */
  readonly earnedLevel: number;
};

/** s61 five-node path: check = earned, lime ring = your tier, lock = ahead; day counts under each. */
export const RankPath = ({ nodes, earnedLevel }: Props) => {
  const pulse = useSeenPop(SEEN_KEY, nodes.length > 0 ? earnedLevel : null);
  const n = nodes.length;
  const reached = nodes.reduce((last, node, i) => (node.state === "locked" ? last : i), -1);
  const inset = asPct(n > 0 ? 50 / n : 0);
  const limePct = asPct(n > 1 && reached > 0 ? (reached / (n - 1)) * 100 : 0);
  return (
    <View style={styles.card}>
      <View style={styles.row}>
        <View pointerEvents="none" style={[styles.line, { left: inset, right: inset }]}>
          <View style={[styles.lime, { width: limePct }]} />
        </View>
        {nodes.map((node) => (
          <View
            key={node.id}
            style={styles.cell}
            accessible
            accessibilityLabel={`${node.title}, ${node.days} days, ${node.state === "locked" ? "locked" : "earned"}`}
          >
            <View style={styles.dotSlot}>
              {node.state === "current" ? (
                <Animated.View style={pulse}>
                  <NodeDot node={node} />
                </Animated.View>
              ) : (
                <NodeDot node={node} />
              )}
            </View>
            <Text style={styles.title} numberOfLines={1}>
              {node.title}
            </Text>
            <Text style={styles.days}>{rankCopy.nodeDays(node.days)}</Text>
          </View>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    minHeight: 120,
    paddingHorizontal: space.sm,
    paddingVertical: 12,
    justifyContent: "center",
    borderRadius: radius.DEFAULT,
    borderWidth: 1,
    borderColor: color.surfaceContainerHigh,
    backgroundColor: color.surfaceContainerLow,
  },
  row: { flexDirection: "row", alignItems: "flex-start" },
  cell: { flex: 1, alignItems: "center" },
  dotSlot: { height: CURRENT, alignItems: "center", justifyContent: "center" },
  /** Track behind the nodes, centre of the first to centre of the last; lime up to your tier. */
  line: { position: "absolute", top: CURRENT / 2 - 1, height: 2, backgroundColor: color.surfaceVariant },
  lime: { height: 2, backgroundColor: color.primaryFixed },
  node: { width: NODE, height: NODE, borderRadius: radius.full, alignItems: "center", justifyContent: "center" },
  done: { backgroundColor: color.primaryFixed },
  current: {
    width: CURRENT,
    height: CURRENT,
    borderWidth: 3,
    borderColor: color.primaryFixed,
    backgroundColor: color.surfaceContainerLow,
  },
  locked: { backgroundColor: color.surfaceContainerHigh },
  title: { marginTop: 4, fontFamily: font.labelBold, fontSize: 11, lineHeight: 14, color: color.onSurface },
  days: { fontFamily: font.body, fontSize: 10, lineHeight: 14, color: color.onSurfaceVariant },
});
