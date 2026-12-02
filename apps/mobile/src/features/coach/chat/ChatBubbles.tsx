import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";

import { planChatCopy } from "@/content/plan-chat";
import { Volt, VOLT_SIZES, type VoltState } from "@/features/volt";
import { voltBodyFrame } from "@/features/volt/volt-geometry";
import { color, font } from "@/theme/tokens";

/**
 * Volt `sm` draws a 69 pt box around a 26 x 32 pt body. The avatar slot is the body; the
 * box hangs outside it (glow, rings) so rows keep the s65 10 pt gap to the bubble.
 */
const BODY = voltBodyFrame(VOLT_SIZES.sm);

/** s65 user bubble: right, lime fill, dark headline text, small top-right corner. */
export const UserBubble = ({ text }: { readonly text: string }) => (
  <View style={styles.userRow}>
    <View style={styles.userBubble}>
      <Text style={styles.userText}>{text}</Text>
    </View>
  </View>
);

type CoachRowProps = {
  /** Live Volt here (newest coach entry only: ≤1 Volt per screen). */
  readonly volt: VoltState | null;
  /** Bump to replay the state (cheer once on Apply). */
  readonly trigger?: number;
  readonly children: ReactNode;
};

/** s65 coach row: Volt `sm` (or an empty slot of the same width) + content column. */
export const CoachRow = ({ volt, trigger = 0, children }: CoachRowProps) => (
  <View style={styles.coachRow}>
    <View style={styles.avatar} pointerEvents="none">
      {volt ? <Volt size="sm" state={volt} trigger={trigger} style={styles.volt} /> : null}
    </View>
    <View style={styles.coachColumn}>{children}</View>
  </View>
);

/** s65 coach bubble: surface-container-high, radius 20, small top-left corner. */
export const CoachText = ({ text, header = false }: { readonly text: string; readonly header?: boolean }) => (
  <View style={styles.coachBubble}>
    <Text style={styles.coachText} accessibilityRole={header ? "header" : undefined}>
      {text}
    </Text>
  </View>
);

/** Server notes under a reply (e.g. an ignored request), small and muted. */
export const CoachNotes = ({ notes }: { readonly notes?: readonly string[] }) =>
  notes && notes.length > 0 ? (
    <View style={styles.notes}>
      {notes.map((w) => (
        <Text key={w} style={styles.note}>
          {w}
        </Text>
      ))}
    </View>
  ) : null;

/** Volt thinks while the preview is drafted. */
export const CoachTyping = () => (
  <CoachRow volt="think">
    <View accessibilityLiveRegion="polite">
      <CoachText text={planChatCopy.preparing} />
    </View>
  </CoachRow>
);

const styles = StyleSheet.create({
  userRow: { flexDirection: "row", justifyContent: "flex-end", paddingLeft: 48 },
  userBubble: {
    flexShrink: 1,
    borderRadius: 20,
    borderTopRightRadius: 4,
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: color.primaryFixed,
  },
  userText: { fontFamily: font.headlineSemi, fontSize: 14, lineHeight: 18, color: color.onPrimaryFixed },
  coachRow: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  avatar: { width: BODY.width, height: BODY.height, marginTop: 4 },
  volt: { position: "absolute", left: -BODY.left, top: -BODY.top },
  coachColumn: { flex: 1, minWidth: 0, gap: 6, alignItems: "flex-start" },
  coachBubble: {
    maxWidth: 270,
    borderRadius: 20,
    borderTopLeftRadius: 4,
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: color.surfaceContainerHigh,
  },
  coachText: { fontFamily: font.body, fontSize: 14, lineHeight: 20, color: color.onSurface },
  notes: { gap: 4, paddingHorizontal: 4 },
  note: { fontFamily: font.body, fontSize: 12, lineHeight: 16, color: color.onSurfaceVariant },
});
