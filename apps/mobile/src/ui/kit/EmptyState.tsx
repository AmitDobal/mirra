import { StyleSheet, View } from "react-native";

import { grid } from "@/theme/r5";
import { Enter } from "@/ui/motion/kit";
import { Volt } from "@/ui/volt/Volt";
import type { VoltPose } from "@/ui/volt/volt-poses";

import { Button } from "./Button";
import { Txt } from "./Txt";

type Props = {
  /** What is missing, ≤ 5 words (`No meals yet`). */
  readonly title: string;
  /** What to do about it, one short line. */
  readonly hint?: string;
  /** The one action that fills this screen. */
  readonly action?: { readonly label: string; readonly onPress: () => void };
  readonly pose?: VoltPose;
  /** compact = inside a card (Volt 72 pt). full = fills an empty screen (Volt 160 pt). */
  readonly size?: "compact" | "full";
};

/**
 * Empty state (spec r5-revamp §4.7): Volt, one line that says what is missing, one button
 * that fixes it. Centred in the free space; never a lone sentence in a void.
 */
export const EmptyState = ({ title, hint, action, pose = "idle", size = "full" }: Props) => {
  const full = size === "full";
  return (
    <Enter style={[styles.root, full ? styles.full : styles.compact]}>
      <Volt pose={pose} size={full ? 160 : 72} spoken={false} />
      <View style={styles.copy}>
        <Txt role={full ? "heading" : "subhead"} center header>
          {title}
        </Txt>
        {hint ? (
          <Txt role="bodySm" ink="muted" center>
            {hint}
          </Txt>
        ) : null}
      </View>
      {action ? <Button label={action.label} onPress={action.onPress} size={full ? "lg" : "md"} inline={!full} /> : null}
    </Enter>
  );
};

const styles = StyleSheet.create({
  root: { alignItems: "center", gap: grid.x4 },
  full: { flex: 1, justifyContent: "center", paddingVertical: grid.x8 },
  compact: { paddingVertical: grid.x4 },
  copy: { gap: grid.x1, alignItems: "center" },
});
