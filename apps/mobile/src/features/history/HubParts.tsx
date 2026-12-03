import { useIsFocused } from "expo-router";
import type { ReactNode } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";

import { HISTORY } from "@/content/history";
import { grid, layout, radii, tone } from "@/theme/r5";
import { Button, Chip, EmptyState, Tag, Txt, Volt } from "@/ui/kit";
import { DUR } from "@/ui/motion/motion-tokens";
import { useReducedMotion } from "@/ui/motion/use-reduced-motion";

import { HUB_TABS, listState, type HubTab } from "./hub-model";

type ChipsProps = { readonly value: HubTab; readonly onChange: (tab: HubTab) => void };

/** Workouts · Meals · Weight · Check-ins: one row on every phone; it scrolls sideways when the text is larger. */
export const HubChips = ({ value, onChange }: ChipsProps) => (
  <ScrollView
    horizontal
    accessibilityRole="tablist"
    showsHorizontalScrollIndicator={false}
    style={styles.rail}
    contentContainerStyle={styles.chips}
  >
    {HUB_TABS.map((id) => (
      <Chip
        key={id}
        label={HISTORY.filters[id]}
        accessibilityLabel={`${HISTORY.filters[id]} history`}
        selected={id === value}
        onPress={() => onChange(id)}
      />
    ))}
  </ScrollView>
);

/** Empty filter: Volt resting, one line, one button that fills it (spec r6-discoverability §5). */
export const HubEmpty = ({ tab, onAction }: { readonly tab: HubTab; readonly onAction: () => void }) => (
  <EmptyState pose="rest" title={HISTORY.empty[tab].line} action={{ label: HISTORY.empty[tab].cta, onPress: onAction }} />
);

/** The whole list failed and nothing is cached: sad Volt, one line, `Try again` (a tap, never a loop). */
export const HubError = ({ onRetry }: { readonly onRetry: () => void }) => {
  const focused = useIsFocused();
  return (
    <View style={styles.error} accessibilityLiveRegion="polite">
      <Volt pose="sad" size={160} paused={!focused} />
      <Txt role="heading" header center>
        {HISTORY.hubError}
      </Txt>
      <Button variant="secondary" label={HISTORY.retry} onPress={onRetry} />
    </View>
  );
};

type ListProps = {
  readonly tab: HubTab;
  readonly rows: number;
  readonly loading: boolean;
  readonly failed: boolean;
  readonly offline?: boolean;
  readonly hasMore?: boolean;
  readonly onMore?: () => void;
  readonly onRetry: () => void;
  readonly onEmptyAction: () => void;
  /** Rendered above the rows when there are rows. */
  readonly top?: ReactNode;
  readonly children: ReactNode;
};

/**
 * One hub list: its loading, error, empty and filled states, plus `Show more` for the next page.
 * Rows that arrive after the blank loading state fade in (opacity, 160 ms) instead of popping.
 */
export const HubList = ({ tab, rows, loading, failed, offline, hasMore, onMore, onRetry, onEmptyAction, top, children }: ListProps) => {
  const reduced = useReducedMotion();
  const state = listState({ rows, loading, failed });
  if (state === "loading") return <View style={styles.loading} />;
  if (state === "error") return <HubError onRetry={onRetry} />;
  if (state === "empty") return <HubEmpty tab={tab} onAction={onEmptyAction} />;
  return (
    <Animated.View entering={reduced ? undefined : FadeIn.duration(DUR.quick)} style={styles.list}>
      {offline ? <Tag label={HISTORY.offline} /> : null}
      {top}
      {children}
      {hasMore && onMore ? <Button variant="ghost" label={HISTORY.more} loading={loading} onPress={onMore} /> : null}
    </Animated.View>
  );
};

/** Leading date tile of a workout row: `Mon` over `12`. */
export const DateTile = ({ weekday, day }: { readonly weekday: string; readonly day: string }) => (
  <View style={styles.date}>
    <Txt role="label" ink="muted" numberOfLines={1}>
      {weekday}
    </Txt>
    <Txt role="buttonSm" ink="strong" numberOfLines={1}>
      {day}
    </Txt>
  </View>
);

const styles = StyleSheet.create({
  // Bleeds to the screen edge so a clipped chip reads as "more this way", not as a cut.
  rail: { marginHorizontal: -layout.margin },
  chips: { gap: grid.x2, paddingHorizontal: layout.margin },
  list: { gap: layout.gutter },
  // Holds the space while the first answer is on its way, so the screen does not jump.
  loading: { minHeight: 240 },
  error: { alignItems: "center", gap: layout.gutter, paddingVertical: layout.section },
  date: {
    width: layout.control,
    height: layout.control,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.thumb,
    backgroundColor: tone.cardRaised,
  },
});
