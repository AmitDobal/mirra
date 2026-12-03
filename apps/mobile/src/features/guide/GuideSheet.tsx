import { useEffect, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";

import { GUIDE, type EntryId } from "@/content/guide";
import { grid, layout } from "@/theme/r5";
import { Button, Sheet, Txt, Volt } from "@/ui/kit";
import { DUR } from "@/ui/motion/motion-tokens";

import { GuideRows } from "./GuideRows";
import { openEntry } from "./open-entry";

type Props = {
  readonly visible: boolean;
  readonly onClose: () => void;
  /** The sheet has left the screen (Today's Volt cheers from here). */
  readonly onClosed?: () => void;
};

/**
 * First-run guide (spec r6-discoverability §3): one sheet, four rows that are real buttons,
 * shown once. Volt hops once when it opens. A row closes the sheet first and navigates from
 * `Sheet.onClosed`: pushing a route (or the Pro sheet) while this Modal is still closing
 * leaves the next one with an empty accessibility tree.
 */
export const GuideSheet = ({ visible, onClose, onClosed }: Props) => {
  const picked = useRef<EntryId | null>(null);
  const [bump, setBump] = useState(0);

  // One hop after the sheet has slid up (Volt ignores `bump` under reduced motion).
  useEffect(() => {
    if (!visible) return;
    const t = setTimeout(() => setBump((n) => n + 1), DUR.settle);
    return () => clearTimeout(t);
  }, [visible]);

  const handlePick = (id: EntryId) => {
    picked.current = id;
    onClose();
  };

  const handleClosed = () => {
    const id = picked.current;
    picked.current = null;
    onClosed?.();
    if (id) openEntry(id);
  };

  return (
    <Sheet
      visible={visible}
      title={GUIDE.title}
      onClose={onClose}
      onClosed={handleClosed}
      footer={<Button label={GUIDE.start} onPress={onClose} />}
    >
      <View style={styles.body}>
        <View style={styles.volt}>
          <Volt pose="idle" size={72} bump={bump} paused={!visible} />
        </View>
        <GuideRows onPick={handlePick} />
        <Txt role="bodySm" ink="muted">
          {GUIDE.later}
        </Txt>
      </View>
    </Sheet>
  );
};

const styles = StyleSheet.create({
  body: { gap: layout.gutter, paddingBottom: grid.x2 },
  volt: { alignItems: "center" },
});
