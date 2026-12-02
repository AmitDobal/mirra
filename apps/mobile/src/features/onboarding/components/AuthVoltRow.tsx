import { StyleSheet, View } from "react-native";

import { VOLT_BUBBLE_GAP, VOLT_QUIZ_LEFT, VOLT_SIZES, Volt, VoltBubble } from "@/features/volt";
import { voltBodyFrame } from "@/features/volt/volt-geometry";
import { space } from "@/theme/tokens";

const md = voltBodyFrame(VOLT_SIZES.md);
/** Body + 6 pt gap + 6 pt shadow (Stitch s14c Volt column). */
const ROW_H = md.height + 12;

type AuthVoltRowProps = {
  readonly text: string;
};

/**
 * S14c quiz spot: Volt `md` (idle) 20 pt from the edge, 20 pt below the header, bubble
 * 12 pt to its right. The body rect is the spot; the Volt box (rings, glow) overflows it.
 */
export const AuthVoltRow = ({ text }: AuthVoltRowProps) => (
  <View style={styles.row}>
    <View style={styles.spot}>
      <Volt size="md" state="idle" style={styles.box} />
    </View>
    <VoltBubble text={text} inset={false} style={styles.bubble} />
  </View>
);

const styles = StyleSheet.create({
  row: {
    marginTop: space.lg,
    // The shell pads 20 pt; Volt's spot is 20 pt from the screen edge too.
    marginLeft: VOLT_QUIZ_LEFT - space.margin,
    flexDirection: "row",
    alignItems: "flex-start",
    gap: VOLT_BUBBLE_GAP,
  },
  spot: { width: md.width, height: ROW_H },
  box: { position: "absolute", left: -md.left, top: -md.top },
  bubble: { flex: 1, marginRight: 0 },
});
