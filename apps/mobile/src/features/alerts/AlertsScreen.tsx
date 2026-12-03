import { router, useFocusEffect } from "expo-router";
import { CheckCheck } from "lucide-react-native";
import { useCallback, useMemo, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";
import Animated, { FadeOut } from "react-native-reanimated";

import { ALERTS } from "@/content/alerts";
import { grid, layout, radii, tone } from "@/theme/r5";
import { Button, Enter, Screen, ScreenHeader, Txt } from "@/ui/kit";
import { DUR } from "@/ui/motion/motion-tokens";
import { useReducedMotion } from "@/ui/motion/use-reduced-motion";

import { AlertFilters } from "./AlertFilters";
import { AlertsEmpty } from "./AlertsEmpty";
import { emptyKind, groupByDay, matchesFilter, unreadLabel, type AlertFilter } from "./alert-model";
import { useAlertsStore } from "./alerts-store";
import { NotificationRow } from "./NotificationRow";
import { SoftAskBanner } from "./SoftAskBanner";

/** Rows that rise in on open (spec §7: banner + first 6 rows); later rows are just there. */
const ENTER_ROWS = 6;

const handleBack = () => {
  if (router.canGoBack()) router.back();
  else router.replace("/(tabs)/today");
};

/**
 * Alerts inbox (r5, spec §8): one job, what did I miss? Kit header, one soft-ask card while
 * alerts are off, filter chips, `Today` / `Earlier` rows, `Load older`. An empty inbox is
 * Volt, one line and one button. Reminder switches live in You (`AlertsReminderPrefs`).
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
  const off = prefs != null && prefs.inAppEnabled !== true;
  const firstLoad = loading && items.length === 0 && !error;
  const empty = !firstLoad && groups.length === 0;
  // With rows on screen the soft ask is a card on top; on an empty inbox it is the empty state's button.
  const showBanner = off && !bannerClosed && items.length > 0;

  const handleNotNow = () => {
    setBannerClosed(true);
    void dismissSoftAsk();
  };

  const markAll =
    unreadCount > 0 ? (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${ALERTS.markAll}, ${ALERTS.newChip(unreadLabel(unreadCount))}`}
        onPress={markAllRead}
        style={({ pressed }) => [styles.round, pressed ? styles.pressed : null]}
      >
        <CheckCheck size={22} color={tone.text} />
      </Pressable>
    ) : null;

  let row = 0;
  return (
    <Screen
      header={<ScreenHeader title={ALERTS.title} onBack={handleBack} trailing={markAll} />}
      onRefresh={hydrate}
      refreshing={loading && items.length > 0}
    >
      <View style={styles.body}>
        {showBanner ? (
          <Enter index={0}>
            <Animated.View exiting={reduced ? undefined : FadeOut.duration(DUR.quick)}>
              <SoftAskBanner onEnable={() => void enable()} onNotNow={handleNotNow} />
            </Animated.View>
          </Enter>
        ) : null}
        {items.length > 0 ? <AlertFilters value={filter} onChange={setFilter} /> : null}

        {firstLoad ? (
          <ActivityIndicator style={styles.spinner} color={tone.accent} />
        ) : empty ? (
          <AlertsEmpty
            kind={emptyKind(error, items.length > 0, filter)}
            canEnable={off}
            onEnable={() => void enable()}
            onRetry={() => void hydrate()}
            onShowAll={() => setFilter("all")}
          />
        ) : (
          groups.map((g) => (
            <View key={g.id} style={styles.group}>
              <Txt role="label" header>
                {ALERTS.groups[g.id]}
              </Txt>
              {g.items.map((item) => {
                row += 1;
                const node = <NotificationRow key={item.id} item={item} onRead={markRead} />;
                return row <= ENTER_ROWS ? (
                  <Enter key={item.id} index={row}>
                    {node}
                  </Enter>
                ) : (
                  node
                );
              })}
            </View>
          ))
        )}

        {nextCursor && !firstLoad && !empty ? (
          <Button
            variant="ghost"
            size="md"
            label={ALERTS.loadOlder}
            loading={loadingMore}
            onPress={() => void loadMore()}
          />
        ) : null}
      </View>
    </Screen>
  );
};

const styles = StyleSheet.create({
  body: { flexGrow: 1, gap: layout.gutter },
  spinner: { paddingVertical: grid.x8 },
  group: { gap: grid.x2, paddingTop: grid.x2 },
  round: {
    width: layout.tapMin,
    height: layout.tapMin,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.pill,
    backgroundColor: tone.card,
  },
  pressed: { backgroundColor: tone.cardRaised },
});
