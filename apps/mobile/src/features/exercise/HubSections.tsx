import { Plus } from "lucide-react-native";
import { memo } from "react";
import { Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from "react-native";

import { loadText, railCardWidth, setsLine } from "@/features/today/today-model";
import type { PlanExercise } from "@/lib/api";
import { grid, layout, radii, tone } from "@/theme/r5";
import { PersonCutout } from "@/features/person/PersonCutout";
import { Card, EmptyState, Tag, Txt, cardInk } from "@/ui/kit";

export const SectionLabel = memo(({ left, right }: { readonly left: string; readonly right?: string }) => (
  <View style={styles.section}>
    <Txt role="heading" header style={styles.flex}>
      {left}
    </Txt>
    {right ? (
      <Txt role="bodySm" ink="muted">
        {right}
      </Txt>
    ) : null}
  </View>
));
SectionLabel.displayName = "SectionLabel";

type TodayProps = {
  readonly title: string;
  readonly minutes: number;
  readonly exercises: readonly PlanExercise[];
  readonly onOpen: (e: PlanExercise) => void;
  readonly onAdd: () => void;
};

const ink = cardInk("lime");

/**
 * Today's session on the hub (spec r5-revamp §8 Exercise hub): the one lime card with the
 * squat cutout, then the session's lifts as a rail of plain cards. No photos, no scrims.
 */
export const TodayRow = memo(({ title, minutes, exercises, onOpen, onAdd }: TodayProps) => {
  const { width } = useWindowDimensions();
  const cardW = railCardWidth(width, layout.margin, layout.gutter);
  const stats = [`${exercises.length} ${exercises.length === 1 ? "lift" : "lifts"}`, minutes > 0 ? `${minutes} min` : null]
    .filter(Boolean)
    .join(" · ");
  return (
    <View style={styles.today}>
      <Card tone="lime" size="hero" style={styles.hero}>
        <View style={styles.heroCopy}>
          <View style={styles.tagRow}>
            <Tag tone="ink" label="Today" />
          </View>
          <Txt role="heading" header color={ink.strong} numberOfLines={2}>
            {title}
          </Txt>
          <Txt role="bodySm" color={ink.muted} numberOfLines={1}>
            {stats}
          </Txt>
        </View>
        <PersonCutout name="squat" size={96} style={styles.cutout} />
      </Card>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.cards}>
        {exercises.map((e, i) => {
          const load = loadText(e.targetLoadKg);
          return (
            <Pressable
              key={e.id}
              accessibilityRole="button"
              accessibilityLabel={`Open ${e.name} from today`}
              onPress={() => onOpen(e)}
              style={({ pressed }) => [styles.card, { width: cardW }, pressed ? styles.pressed : null]}
            >
              <View style={styles.order}>
                <Txt role="buttonSm" ink="strong">
                  {i + 1}
                </Txt>
              </View>
              <Txt role="subhead" ink="strong" numberOfLines={2} style={styles.name}>
                {e.name}
              </Txt>
              <Txt role="bodySm" ink="muted" numberOfLines={1}>
                {setsLine(e.targetSets, e.targetReps)}
              </Txt>
              {load ? (
                <Txt role="bodySm" color={tone.accent} numberOfLines={1}>
                  {load}
                </Txt>
              ) : null}
            </Pressable>
          );
        })}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Add exercise to today"
          onPress={onAdd}
          style={({ pressed }) => [styles.card, styles.addCard, { width: cardW }, pressed ? styles.pressed : null]}
        >
          <Plus size={24} color={tone.accent} />
          <Txt role="buttonSm" ink="strong">
            Add a lift
          </Txt>
        </Pressable>
      </ScrollView>
    </View>
  );
});
TodayRow.displayName = "TodayRow";

type EmptyProps = {
  readonly onClear: () => void;
  /** The list failed to load (offline, server down) rather than matched nothing. */
  readonly failed?: boolean;
};

/** No results, or the library did not load: Volt, one line, one button (spec §4.7). */
export const HubEmpty = ({ onClear, failed = false }: EmptyProps) => (
  <View accessibilityLiveRegion="polite">
    <EmptyState
      size="compact"
      pose={failed ? "sad" : "think"}
      title={failed ? "Could not load exercises" : "No matches"}
      hint={failed ? "Check your connection" : "Try a muscle or a piece of equipment"}
      action={{ label: failed ? "Try again" : "Clear filters", onPress: onClear }}
    />
  </View>
);

const styles = StyleSheet.create({
  flex: { flex: 1 },
  section: { flexDirection: "row", alignItems: "center", minHeight: layout.tapMin, marginBottom: grid.x1 },
  today: { gap: layout.gutter, marginBottom: layout.section },
  hero: { flexDirection: "row", alignItems: "flex-end", gap: grid.x3, paddingBottom: 0 },
  heroCopy: { minWidth: 0, flex: 1, gap: grid.x1, paddingBottom: grid.x5 },
  tagRow: { flexDirection: "row", marginBottom: grid.x1 },
  cutout: { marginRight: -grid.x1 },
  bleed: { marginHorizontal: -layout.margin },
  cards: { gap: layout.gutter, paddingHorizontal: layout.margin },
  card: {
    minHeight: 148,
    gap: grid.x1,
    borderRadius: radii.tile,
    padding: grid.x4,
    backgroundColor: tone.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: tone.hairline,
  },
  addCard: { alignItems: "center", justifyContent: "center", gap: grid.x2, backgroundColor: tone.cardRaised },
  pressed: { opacity: 0.8 },
  order: {
    width: grid.x8,
    height: grid.x8,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.pill,
    backgroundColor: tone.cardRaised,
    marginBottom: grid.x2,
  },
  name: { minHeight: 44 },
});
