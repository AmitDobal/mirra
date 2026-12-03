import type { WorkoutTemplate } from "@mirra/contracts";
import { router, useFocusEffect, useIsFocused, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { FadeOut, LinearTransition } from "react-native-reanimated";

import { MY_WORKOUTS } from "@/content/templates";
import { openProUpsell } from "@/features/you/AiLimitSheet";
import { useIsPro } from "@/stores/pro-access";
import { grid, layout } from "@/theme/r5";
import { Button, EmptyState, ListRow, Screen, ScreenHeader, Tag, Txt, Volt, enterAt } from "@/ui/kit";
import { useReducedMotion } from "@/ui/motion";
import { DUR } from "@/ui/motion/motion-tokens";
import { useColdBackFallback } from "@/ui/nav";

import { TemplateCard, TemplateCardSkeleton } from "./TemplateCard";
import { TemplateSheets, type TemplateSheet } from "./TemplateSheets";
import { TEMPLATE_ROUTES, leaveTemplates, openNewWorkout } from "./template-routes";
import { askVoltGate } from "./template-view";
import { useTemplatesStore } from "./templates-store";

const SKELETONS = [0, 1, 2];

/**
 * My workouts (r6 §6.2): one job, pick or make a workout. `Ask Volt` is always the first row
 * (a `Pro` tag and the Pro sheet for free accounts: no request), then one card per workout,
 * newest first. `New workout` is the one sticky action. Hand-made workouts are free for all.
 */
export const TemplatesScreen = () => {
  const { open } = useLocalSearchParams<{ open?: string }>();
  const focused = useIsFocused();
  const reduced = useReducedMotion();
  const isPro = useIsPro();
  const items = useTemplatesStore((s) => s.items);
  const status = useTemplatesStore((s) => s.status);
  const offline = useTemplatesStore((s) => s.offline);
  const notice = useTemplatesStore((s) => s.notice);
  const hydrate = useTemplatesStore((s) => s.hydrate);
  const [sheet, setSheet] = useState<TemplateSheet>(null);
  const [refreshing, setRefreshing] = useState(false);
  // Cards on screen at first paint stagger in once; later ones (saved, duplicated) rise alone.
  const firstPaint = useRef(true);
  const opened = useRef(false);

  useColdBackFallback(leaveTemplates);

  useFocusEffect(
    useCallback(() => {
      void hydrate();
      return () => useTemplatesStore.getState().setNotice(null);
    }, [hydrate]),
  );

  useEffect(() => {
    if (status === "ready") firstPaint.current = false;
  }, [status]);

  // `/templates?open=<id>` (Exercise tab rail): show that workout's detail once.
  useEffect(() => {
    if (!open || opened.current || !items.some((t) => t.id === open)) return;
    opened.current = true;
    setSheet({ kind: "detail", id: open });
  }, [open, items]);

  const onAsk = useCallback(() => {
    if (askVoltGate(isPro) === "paywall") openProUpsell();
    else router.push(TEMPLATE_ROUTES.ask);
  }, [isPro]);
  const onOpen = useCallback((t: WorkoutTemplate) => setSheet({ kind: "detail", id: t.id }), []);
  const onMore = useCallback((t: WorkoutTemplate) => setSheet({ kind: "more", id: t.id }), []);
  const onRefresh = async () => {
    setRefreshing(true);
    await hydrate({ force: true });
    setRefreshing(false);
  };

  const loading = status === "idle" || status === "loading";
  const line = notice ?? (offline ? MY_WORKOUTS.offlineList : null);

  return (
    <Screen
      header={<ScreenHeader title={MY_WORKOUTS.title} onBack={leaveTemplates} />}
      footer={<Button label={MY_WORKOUTS.newWorkout} onPress={openNewWorkout} />}
      onRefresh={onRefresh}
      refreshing={refreshing}
    >
      <View style={styles.stack}>
        <Animated.View entering={enterAt(0, reduced)}>
          <ListRow
            title={MY_WORKOUTS.ask.row}
            sub={MY_WORKOUTS.ask.rowSub}
            leading={<Volt pose="idle" size={48} paused={!focused || sheet !== null} />}
            trailing={isPro ? undefined : <Tag tone="lilac" label={MY_WORKOUTS.ask.pro} />}
            accessibilityLabel={
              isPro
                ? `${MY_WORKOUTS.ask.row}, ${MY_WORKOUTS.ask.rowSub}`
                : `${MY_WORKOUTS.ask.row}, ${MY_WORKOUTS.ask.rowSub}, ${MY_WORKOUTS.ask.pro}`
            }
            onPress={onAsk}
          />
        </Animated.View>

        {line ? (
          <View accessibilityLiveRegion="polite">
            <Txt role="bodySm" ink="body">
              {line}
            </Txt>
          </View>
        ) : null}

        {loading && items.length === 0 ? (
          SKELETONS.map((i) => <TemplateCardSkeleton key={i} />)
        ) : status === "error" ? (
          <EmptyState
            pose="sad"
            title={MY_WORKOUTS.loadFailed.title}
            hint={MY_WORKOUTS.loadFailed.hint}
            action={{ label: MY_WORKOUTS.loadFailed.retry, onPress: () => void hydrate({ force: true }) }}
          />
        ) : items.length === 0 ? (
          // The sticky `New workout` below is the action; a second button here would compete.
          <EmptyState title={MY_WORKOUTS.empty.title} hint={MY_WORKOUTS.empty.hint} />
        ) : (
          items.map((t, i) => (
            <Animated.View
              key={t.id}
              entering={enterAt(firstPaint.current ? i + 1 : 0, reduced)}
              exiting={reduced ? undefined : FadeOut.duration(DUR.quick)}
              layout={reduced ? undefined : LinearTransition.duration(DUR.enter)}
            >
              <TemplateCard template={t} index={i} onOpen={onOpen} onMore={onMore} />
            </Animated.View>
          ))
        )}
      </View>
      <TemplateSheets sheet={sheet} setSheet={setSheet} />
    </Screen>
  );
};

const styles = StyleSheet.create({
  stack: { flexGrow: 1, gap: layout.gutter, paddingBottom: grid.x4 },
});
