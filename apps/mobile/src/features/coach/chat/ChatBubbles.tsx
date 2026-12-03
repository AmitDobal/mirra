import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import { planChatCopy } from "@/content/plan-chat";
import { grid, radii, tone } from "@/theme/r5";
import { Txt, Volt, type VoltPose } from "@/ui/kit";

/** Volt beside the newest coach entry (spec §8: 48 pt in plan chat). */
const VOLT = 48;

/** User bubble: right, lime fill, dark label, small top-right corner. */
export const UserBubble = ({ text }: { readonly text: string }) => (
  <View style={styles.userRow}>
    <View style={styles.userBubble}>
      <Txt role="buttonSm" color={tone.onAccent}>
        {text}
      </Txt>
    </View>
  </View>
);

type CoachRowProps = {
  /** Volt stands here (newest coach entry only: one Volt per screen). */
  readonly volt: VoltPose | null;
  /** False while the screen is not focused: Volt holds still. */
  readonly live?: boolean;
  readonly children: ReactNode;
};

/** Coach row: Volt (or an empty slot of the same width, so bubbles stay in one column) + content. */
export const CoachRow = ({ volt, live = true, children }: CoachRowProps) => (
  <View style={styles.coachRow}>
    <View style={styles.avatar} pointerEvents="none">
      {volt ? <Volt pose={volt} size={VOLT} paused={!live} spoken={false} /> : null}
    </View>
    <View style={styles.coachColumn}>{children}</View>
  </View>
);

/** Coach bubble: raised surface, small top-left corner. */
export const CoachText = ({ text, header = false }: { readonly text: string; readonly header?: boolean }) => (
  <View style={styles.coachBubble}>
    <Txt role="bodySm" ink="strong" header={header}>
      {text}
    </Txt>
  </View>
);

/** Server notes under a reply (e.g. an ignored request). */
export const CoachNotes = ({ notes }: { readonly notes?: readonly string[] }) =>
  notes && notes.length > 0 ? (
    <View style={styles.notes}>
      {notes.map((w) => (
        <Txt key={w} role="bodySm" ink="muted">
          {w}
        </Txt>
      ))}
    </View>
  ) : null;

/** Volt thinks while the preview is drafted. */
export const CoachTyping = ({ live = true }: { readonly live?: boolean }) => (
  <CoachRow volt="think" live={live}>
    <View accessibilityLiveRegion="polite">
      <CoachText text={planChatCopy.preparing} />
    </View>
  </CoachRow>
);

const styles = StyleSheet.create({
  userRow: { flexDirection: "row", justifyContent: "flex-end", paddingLeft: grid.x12 },
  userBubble: {
    flexShrink: 1,
    borderRadius: radii.tile,
    borderTopRightRadius: grid.x1,
    paddingHorizontal: grid.x4,
    paddingVertical: grid.x3,
    backgroundColor: tone.accent,
  },
  coachRow: { flexDirection: "row", alignItems: "flex-start", gap: grid.x2 },
  avatar: { width: VOLT, height: VOLT },
  coachColumn: { flex: 1, minWidth: 0, gap: grid.x2, alignItems: "flex-start" },
  coachBubble: {
    maxWidth: "100%",
    borderRadius: radii.tile,
    borderTopLeftRadius: grid.x1,
    paddingHorizontal: grid.x4,
    paddingVertical: grid.x3,
    backgroundColor: tone.cardRaised,
  },
  notes: { gap: grid.x1, paddingHorizontal: grid.x1 },
});
