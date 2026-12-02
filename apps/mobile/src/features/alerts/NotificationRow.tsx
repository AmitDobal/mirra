import { router, type Href } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import Animated, { FadeOut } from "react-native-reanimated";

import { ALERTS } from "@/content/alerts";
import type { NotificationItem } from "@/lib/api";
import { color, font, radius, space, type } from "@/theme/tokens";
import { useReducedMotion } from "@/ui/motion/use-reduced-motion";
import { IconTile, PressCard } from "@/ui/visual";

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

/** s69 row: kind tile, title + time, one-line body, at most one lime pill. Unread = lime dot. */
export const NotificationRow = ({ item, onRead, now }: Props) => {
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
    <PressCard
      accessibilityLabel={`${unread ? `${ALERTS.unreadA11y}. ` : ""}${title}. ${body}. ${ago}`}
      onPress={handlePress}
      style={styles.card}
    >
      <IconTile icon={TILE_ICON[tile.icon]} tone={tile.tone} size={44} />
      <View style={styles.main}>
        <View style={styles.top}>
          <Text style={styles.title} numberOfLines={1}>
            {title}
          </Text>
          {unread ? (
            <Animated.View exiting={reduced ? undefined : FadeOut.duration(200)} style={styles.dot} />
          ) : null}
          <Text style={styles.time}>{ago}</Text>
        </View>
        <Text style={styles.body} numberOfLines={2}>
          {body}
        </Text>
      </View>
      {pill ? (
        <View style={styles.pill}>
          <Text style={styles.pillText}>{pill.label}</Text>
        </View>
      ) : null}
    </PressCard>
  );
};

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 14,
    padding: space.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: color.surfaceContainerHigh,
    backgroundColor: color.surfaceContainerLow,
  },
  main: { flex: 1, minWidth: 0 },
  top: { flexDirection: "row", alignItems: "center", gap: space.sm },
  title: {
    flex: 1,
    minWidth: 0,
    fontFamily: font.headlineSemi,
    fontSize: type.labelLg.size,
    lineHeight: type.labelLg.line,
    color: color.onSurface,
  },
  dot: { width: 6, height: 6, borderRadius: radius.full, backgroundColor: color.primaryFixed },
  time: {
    fontVariant: ["tabular-nums"],
    fontFamily: font.label,
    fontSize: type.bodySm.size,
    lineHeight: type.bodySm.line,
    color: color.onSurfaceVariant,
  },
  body: {
    marginTop: 2,
    fontFamily: font.body,
    fontSize: type.bodySm.size,
    lineHeight: type.bodySm.line,
    color: color.onSurfaceVariant,
  },
  pill: {
    alignSelf: "center",
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: radius.full,
    backgroundColor: color.primaryFixed,
  },
  pillText: {
    fontFamily: font.label,
    fontSize: type.labelMd.size,
    lineHeight: type.labelMd.line,
    color: color.onPrimaryFixed,
  },
});
