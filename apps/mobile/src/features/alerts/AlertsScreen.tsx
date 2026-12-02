import { useFocusEffect } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import Animated, { FadeOut } from "react-native-reanimated";

import { ALERTS } from "@/content/alerts";
import { color, font, space, type } from "@/theme/tokens";
import { useReducedMotion } from "@/ui/motion/use-reduced-motion";
import { ScreenScroll } from "@/ui/ScreenScroll";

import { AlertFilters } from "./AlertFilters";
import { AlertsEmpty } from "./AlertsEmpty";
import { AlertsHeader } from "./AlertsHeader";
import { emptyKind, groupByDay, matchesFilter, type AlertFilter } from "./alert-model";
import { useAlertsStore } from "./alerts-store";
import { NotificationRow } from "./NotificationRow";
import { SoftAskBanner } from "./SoftAskBanner";

/**
 * s69 Alerts inbox (AMI-212, data from AMI-155): header + `n new`, one-line soft ask, filter
 * chips, `Today` / `Earlier` rows, `Load older`. Reminder switches live in You › Alerts
 * (`AlertsReminderPrefs`, mounted by AMI-213). In-app only, no phone push yet.
 */
export const AlertsScreen = () => {
  const items = useAlertsStore((s) => s.items);
  const unreadCount = useAlertsStore((s) => s.unreadCount);
  const nextCursor = useAlertsStore((s) => s.nextCursor);
  const prefs = useAlertsStore((s) => s.prefs);
  const loading = useAlertsStore((s) => s.loading);
  const loadingMore = useAlertsStore((s) => s.loadingMore);
  const error = useAlertsStore((s) => s.error);
  const hydrate = useAlertsStore((s) => s.hydrate);
  const loadMore = useAlertsStore((s) => s.loadMore);
  const markRead = useAlertsStore((s) => s.markRead);
  const markAllRead = useAlertsStore((s) => s.markAllRead);
  const enable = useAlertsStore((s) => s.enable);
  const dismissSoftAsk = useAlertsStore((s) => s.dismissSoftAsk);

  const reduced = useReducedMotion();
  const [filter, setFilter] = useState<AlertFilter>("all");
  const [bannerClosed, setBannerClosed] = useState(false);

  useFocusEffect(
    useCallback(() => {
      void hydrate();
    }, [hydrate]),
  );

  const groups = useMemo(() => groupByDay(items.filter((n) => matchesFilter(filter, n))), [items, filter]);
  const showBanner = prefs != null && prefs.inAppEnabled !== true && !bannerClosed;
  const firstLoad = loading && items.length === 0 && !error;

  const handleNotNow = () => {
    setBannerClosed(true);
    void dismissSoftAsk();
  };

  return (
    <ScreenScroll onRefresh={hydrate} refreshing={loading && items.length > 0}>
      <AlertsHeader unreadCount={unreadCount} onMarkAll={markAllRead} />
      <View style={styles.body}>
        {showBanner ? (
          <Animated.View exiting={reduced ? undefined : FadeOut.duration(200)}>
            <SoftAskBanner onEnable={() => void enable()} onNotNow={handleNotNow} />
          </Animated.View>
        ) : null}
        <AlertFilters value={filter} onChange={setFilter} />

        {firstLoad ? (
          <ActivityIndicator style={styles.spinner} color={color.primaryFixed} />
        ) : groups.length === 0 ? (
          <AlertsEmpty
            kind={emptyKind(error, items.length > 0, filter)}
            onRetry={() => void hydrate()}
            onShowAll={() => setFilter("all")}
          />
        ) : (
          groups.map((g) => (
            <View key={g.id} style={styles.group}>
              <Text accessibilityRole="header" style={styles.groupLabel}>
                {ALERTS.groups[g.id]}
              </Text>
              <View style={styles.rows}>
                {g.items.map((item) => (
                  <NotificationRow key={item.id} item={item} onRead={markRead} />
                ))}
              </View>
            </View>
          ))
        )}

        {nextCursor && !firstLoad ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={ALERTS.loadOlder}
            accessibilityState={{ busy: loadingMore }}
            disabled={loadingMore}
            onPress={() => void loadMore()}
            style={({ pressed }) => [styles.older, pressed && styles.pressed]}
          >
            <Text style={styles.olderText}>{loadingMore ? ALERTS.loadingOlder : ALERTS.loadOlder}</Text>
          </Pressable>
        ) : null}
      </View>
    </ScreenScroll>
  );
};

const styles = StyleSheet.create({
  body: { marginTop: space.sm, gap: space.md },
  spinner: { paddingVertical: space.xl },
  group: { gap: space.md, paddingTop: space.sm },
  rows: { gap: space.sm },
  groupLabel: {
    fontFamily: font.labelBold,
    fontSize: type.labelCaps.size,
    lineHeight: type.labelCaps.line,
    letterSpacing: 0.9,
    textTransform: "uppercase",
    color: color.onSurfaceVariant,
  },
  older: { alignItems: "center", paddingVertical: space.md, minHeight: space.touch },
  pressed: { opacity: 0.6 },
  olderText: { fontFamily: font.label, fontSize: type.labelMd.size, lineHeight: type.labelMd.line, color: color.primaryFixed },
});
