import { StyleSheet, Text, View } from "react-native";

import { ALERTS } from "@/content/alerts";
import { Volt } from "@/features/volt";
import { color, font, radius, space, type } from "@/theme/tokens";
import { PressCard } from "@/ui/visual";

import type { EmptyKind } from "./alert-model";

const LINE: Record<EmptyKind, string> = {
  failed: ALERTS.failed,
  none: ALERTS.emptyNone,
  unread: ALERTS.emptyUnread,
  filter: ALERTS.emptyFilter,
};

type Props = {
  readonly kind: EmptyKind;
  readonly onRetry: () => void;
  readonly onShowAll: () => void;
};

/** Volt sm + ≤6 words + one action (spec §6). A brand-new inbox needs no action. */
export const AlertsEmpty = ({ kind, onRetry, onShowAll }: Props) => {
  const action =
    kind === "failed"
      ? { label: ALERTS.retry, onPress: onRetry }
      : kind === "none"
        ? null
        : { label: ALERTS.showAll, onPress: onShowAll };
  return (
    <View style={styles.root}>
      <Volt size="sm" state="idle" />
      <Text accessibilityLiveRegion="polite" style={styles.line}>
        {LINE[kind]}
      </Text>
      {action ? (
        <PressCard accessibilityLabel={action.label} onPress={action.onPress} style={styles.pill}>
          <Text style={styles.pillText}>{action.label}</Text>
        </PressCard>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  root: { alignItems: "center", gap: space.sm + 4, paddingVertical: space.xl },
  line: { fontFamily: font.bodyMedium, fontSize: type.bodyMd.size, lineHeight: type.bodyMd.line, color: color.onSurfaceVariant },
  pill: { paddingHorizontal: space.md, paddingVertical: space.sm, borderRadius: radius.full, backgroundColor: color.primaryFixed },
  pillText: { fontFamily: font.label, fontSize: type.labelMd.size, lineHeight: type.labelMd.line, color: color.onPrimaryFixed },
});
