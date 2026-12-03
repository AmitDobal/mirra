import { router, type Href } from "expo-router";
import { memo } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { FadeOut } from "react-native-reanimated";

import { ALERTS } from "@/content/alerts";
import type { NotificationItem } from "@/lib/api";
import { grid, layout, radii, tone } from "@/theme/r5";
import { Card, Tag, Txt } from "@/ui/kit";
import { DUR } from "@/ui/motion/motion-tokens";
import { useReducedMotion } from "@/ui/motion/use-reduced-motion";
import { IconTile } from "@/ui/visual";

import { TILE_ICON } from "./alert-meta";
import { displayText, rowPill, safeRoute, shortAgo, tileFor } from "./alert-model";

type Props = {
  readonly item: NotificationItem;
  readonly onRead: (id: string) => void;
  /** Injected for tests / previews; defaults to the clock. */
  readonly now?: number;
};

const open = (route: string | null) => {
  if (!route) return;
  try {
    router.push(route as Href);
  } catch {
    /* unknown route from a newer server: stay in the inbox (row is still marked read) */
  }
};

/**
 * Alert row (r5): kind tile, title + time, body, at most one tag. Unread = lime dot, which
 * fades out (160 ms) when the row is read. The whole row is one button.
 */
export const NotificationRow = memo(({ item, onRead, now }: Props) => {
  const reduced = useReducedMotion();
  const tile = tileFor(item.kind);
  const unread = item.readAt == null;
  const pill = rowPill(item.payload);
  const title = displayText(item.kind, item.title);
  const body = displayText(item.kind, item.body);
  const ago = shortAgo(item.createdAt, now);

  const handlePress = () => {
    onRead(item.id);
    open(safeRoute(item.payload?.route));
  };

  return (
    <Card
      accessibilityLabel={`${unread ? `${ALERTS.unreadA11y}. ` : ""}${title}. ${body}. ${ago}`}
      onPress={handlePress}
      style={styles.card}
    >
      <IconTile icon={TILE_ICON[tile.icon]} tone={tile.tone} size={layout.control} />
      <View style={styles.main}>
        <View style={styles.top}>
          <Txt role="subhead" numberOfLines={1} style={styles.flex}>
            {title}
          </Txt>
          {unread ? (
            <Animated.View exiting={reduced ? undefined : FadeOut.duration(DUR.quick)} style={styles.dot} />
          ) : null}
          <Txt role="caption" style={styles.time}>
            {ago}
          </Txt>
        </View>
        <Txt role="bodySm" ink="muted" numberOfLines={2}>
          {body}
        </Txt>
        {pill ? (
          <View style={styles.tag}>
            <Tag tone="lime" label={pill.label} />
          </View>
        ) : null}
      </View>
    </Card>
  );
});
NotificationRow.displayName = "NotificationRow";

const styles = StyleSheet.create({
  flex: { minWidth: 0, flex: 1 },
  card: { flexDirection: "row", alignItems: "flex-start", gap: grid.x3 },
  main: { minWidth: 0, flex: 1, gap: 2 },
  top: { flexDirection: "row", alignItems: "center", gap: grid.x2 },
  dot: { width: grid.x2, height: grid.x2, borderRadius: radii.pill, backgroundColor: tone.accent },
  time: { fontVariant: ["tabular-nums"] },
  tag: { flexDirection: "row", marginTop: grid.x2 },
});
