import type { WorkoutTemplate } from "@mirra/contracts";
import { MoreHorizontal } from "lucide-react-native";
import { memo } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Animated from "react-native-reanimated";

import { MY_WORKOUTS } from "@/content/templates";
import { PersonThumb } from "@/features/person/PersonCutout";
import { grid, layout, radii, tone } from "@/theme/r5";
import { Tag, Txt } from "@/ui/kit";
import { usePressScale } from "@/ui/motion";

import { cardLine, sourceTag } from "./template-view";

type Props = {
  readonly template: WorkoutTemplate;
  readonly index: number;
  readonly onOpen: (t: WorkoutTemplate) => void;
  readonly onMore: (t: WorkoutTemplate) => void;
};

/** Height of one card; the skeleton uses it so the list does not jump when it loads. */
export const CARD_HEIGHT = 80;

/**
 * One workout in the list: athlete thumb, name, `6 exercises · about 45 min`, the `Volt made`
 * tag for AI workouts, and a 44 pt `…` button. The card and the button are siblings, so
 * VoiceOver reads two separate buttons.
 */
export const TemplateCard = memo(function TemplateCard({ template, index, onOpen, onMore }: Props) {
  const { style: scale, onPressIn, onPressOut } = usePressScale();
  const tag = sourceTag(template.source);
  const line = cardLine(template);
  return (
    <Animated.View style={[styles.card, scale]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={MY_WORKOUTS.open(template.name)}
        accessibilityHint={tag ? `${line}, ${tag}` : line}
        onPress={() => onOpen(template)}
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        style={styles.main}
      >
        <PersonThumb lift={template.name} index={index} size={48} />
        <View style={styles.copy}>
          <Txt role="subhead" fit>
            {template.name}
          </Txt>
          <Txt role="bodySm" ink="muted" numberOfLines={1}>
            {line}
          </Txt>
        </View>
        {tag ? <Tag tone="lilac" label={tag} /> : null}
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={MY_WORKOUTS.more(template.name)}
        onPress={() => onMore(template)}
        style={({ pressed }) => [styles.more, pressed ? styles.pressed : null]}
      >
        <MoreHorizontal size={20} color={tone.text} />
      </Pressable>
    </Animated.View>
  );
});

/** Loading placeholder with the card's exact geometry. */
export const TemplateCardSkeleton = () => (
  <View style={styles.card} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
    <View style={styles.main}>
      <View style={styles.skelThumb} />
      <View style={styles.copy}>
        <View style={[styles.bar, styles.barLong]} />
        <View style={[styles.bar, styles.barShort]} />
      </View>
    </View>
  </View>
);

const styles = StyleSheet.create({
  card: {
    minHeight: CARD_HEIGHT,
    flexDirection: "row",
    alignItems: "center",
    gap: grid.x2,
    borderRadius: radii.tile,
    paddingLeft: grid.x4,
    paddingRight: grid.x2,
    backgroundColor: tone.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: tone.hairline,
  },
  main: {
    minWidth: 0,
    flex: 1,
    alignSelf: "stretch",
    flexDirection: "row",
    alignItems: "center",
    gap: grid.x3,
    paddingVertical: grid.x4,
  },
  copy: { minWidth: 0, flex: 1, gap: 2 },
  more: {
    width: layout.tapMin,
    height: layout.tapMin,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.pill,
    backgroundColor: tone.cardRaised,
  },
  pressed: { opacity: 0.7 },
  skelThumb: { width: 48, height: 48, borderRadius: radii.thumb, backgroundColor: tone.cardRaised },
  bar: { height: 12, borderRadius: 6, backgroundColor: tone.cardRaised },
  barLong: { width: "64%" },
  barShort: { width: "40%" },
});
