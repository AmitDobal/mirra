import { router, useFocusEffect } from "expo-router";
import { Plus } from "lucide-react-native";
import { memo, useCallback } from "react";
import { Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from "react-native";

import { MY_WORKOUTS } from "@/content/templates";
import { railCardWidth } from "@/features/today/today-model";
import { grid, layout, radii, tone } from "@/theme/r5";
import { Tag, Txt } from "@/ui/kit";

import { TEMPLATE_ROUTES, openNewWorkout } from "./template-routes";
import { cardLine, sourceTag } from "./template-view";
import { useTemplatesStore } from "./templates-store";

/** The rail is a shortcut, not the list: the newest few, then `See all`. */
const RAIL_MAX = 8;

/**
 * `My workouts` at the top of the Exercise tab (browsing only, r6 §6.1): `New workout` first,
 * then the user's newest workouts. The next card peeks so the row reads as scrollable. Loads
 * the list on focus (a plain GET; never an AI call).
 */
export const MyWorkoutsRail = memo(function MyWorkoutsRail() {
  const { width } = useWindowDimensions();
  const cardW = railCardWidth(width, layout.margin, layout.gutter);
  const items = useTemplatesStore((s) => s.items);
  const hydrate = useTemplatesStore((s) => s.hydrate);

  useFocusEffect(
    useCallback(() => {
      void hydrate();
    }, [hydrate]),
  );

  return (
    <View style={styles.root}>
      <View style={styles.head}>
        <Txt role="heading" header style={styles.flex}>
          {MY_WORKOUTS.title}
        </Txt>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${MY_WORKOUTS.seeAll}, ${MY_WORKOUTS.title}`}
          hitSlop={8}
          onPress={() => router.push(TEMPLATE_ROUTES.list)}
          style={({ pressed }) => [styles.seeAll, pressed ? styles.pressed : null]}
        >
          <Txt role="buttonSm" ink="accent">
            {MY_WORKOUTS.seeAll}
          </Txt>
        </Pressable>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.cards}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={MY_WORKOUTS.newWorkout}
          onPress={openNewWorkout}
          style={({ pressed }) => [styles.card, styles.newCard, { width: cardW }, pressed ? styles.pressed : null]}
        >
          <View style={styles.plus}>
            <Plus size={20} color={tone.onAccent} strokeWidth={3} />
          </View>
          <Txt role="subhead">{MY_WORKOUTS.newWorkout}</Txt>
        </Pressable>
        {items.slice(0, RAIL_MAX).map((t) => {
          const tag = sourceTag(t.source);
          return (
            <Pressable
              key={t.id}
              accessibilityRole="button"
              accessibilityLabel={MY_WORKOUTS.open(t.name)}
              accessibilityHint={cardLine(t)}
              onPress={() => router.push(TEMPLATE_ROUTES.detail(t.id))}
              style={({ pressed }) => [styles.card, { width: cardW }, pressed ? styles.pressed : null]}
            >
              <Txt role="subhead" numberOfLines={2} style={styles.name}>
                {t.name}
              </Txt>
              <Txt role="bodySm" ink="muted" numberOfLines={2}>
                {cardLine(t)}
              </Txt>
              {tag ? (
                <View style={styles.tag}>
                  <Tag tone="lilac" label={tag} />
                </View>
              ) : null}
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
});

const styles = StyleSheet.create({
  root: { gap: grid.x1, marginBottom: layout.section },
  flex: { flex: 1 },
  head: { flexDirection: "row", alignItems: "center", minHeight: layout.tapMin },
  seeAll: { minHeight: layout.tapMin, justifyContent: "center" },
  bleed: { marginHorizontal: -layout.margin },
  cards: { gap: layout.gutter, paddingHorizontal: layout.margin },
  card: {
    minHeight: 132,
    gap: grid.x1,
    borderRadius: radii.tile,
    padding: grid.x4,
    backgroundColor: tone.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: tone.hairline,
  },
  newCard: { justifyContent: "space-between", backgroundColor: tone.cardRaised },
  plus: {
    width: layout.tapMin,
    height: layout.tapMin,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.pill,
    backgroundColor: tone.accent,
  },
  name: { minHeight: 44 },
  tag: { marginTop: grid.x1 },
  pressed: { opacity: 0.8 },
});
