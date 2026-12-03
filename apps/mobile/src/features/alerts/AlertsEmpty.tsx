import { View } from "react-native";

import { ALERTS } from "@/content/alerts";
import { EmptyState } from "@/ui/kit";

import type { EmptyKind } from "./alert-model";

const LINE: Record<EmptyKind, string> = {
  failed: ALERTS.failed,
  none: ALERTS.emptyNone,
  unread: ALERTS.emptyUnread,
  filter: ALERTS.emptyFilter,
};

type Props = {
  readonly kind: EmptyKind;
  /** Alerts are off: a brand-new inbox offers the switch (spec §4.7 table). */
  readonly canEnable: boolean;
  readonly onEnable: () => void;
  readonly onRetry: () => void;
  readonly onShowAll: () => void;
};

/** Volt at 160 pt, one line, one button (audit A-06). Volt looks sad only when the load failed. */
export const AlertsEmpty = ({ kind, canEnable, onEnable, onRetry, onShowAll }: Props) => {
  const action =
    kind === "failed"
      ? { label: ALERTS.retry, onPress: onRetry }
      : kind === "none"
        ? canEnable
          ? { label: ALERTS.softAsk, onPress: onEnable }
          : undefined
        : { label: ALERTS.showAll, onPress: onShowAll };
  return (
    <View accessibilityLiveRegion="polite" style={{ flex: 1 }}>
      <EmptyState pose={kind === "failed" ? "sad" : "idle"} title={LINE[kind]} action={action} />
    </View>
  );
};
