import { Check } from "lucide-react-native";
import { Pressable, StyleSheet, View } from "react-native";
import Animated from "react-native-reanimated";

import { FUEL } from "@/content/fuel";
import type { PlannedMeal } from "@/lib/api";
import { grid, radii, text, tone } from "@/theme/r5";
import { Button, Tag, Txt } from "@/ui/kit";
import { useCheckPop } from "@/ui/motion/micro";

import { railBadge } from "./fuel-model";

type Props = {
  readonly meal: PlannedMeal;
  readonly width: number;
  readonly busy: boolean;
  readonly onLog: (meal: PlannedMeal) => void;
  readonly onOpen: (meal: PlannedMeal) => void;
  readonly onMenu: (meal: PlannedMeal) => void;
};

const slotLabel = (slot: string): string => slot.charAt(0).toUpperCase() + slot.slice(1);

/**
 * One planned meal. No photo (the old stock photo matched no real meal): slot tag, name on
 * two fixed lines so every card is the same height, kcal, then one action on its own row.
 * Open = `Log`. Logged = a tag whose check pops once. Tap the copy for details, long press for more.
 */
export const PlanRailCard = ({ meal, width, busy, onLog, onOpen, onMenu }: Props) => {
  const badge = railBadge(meal.status);
  const pop = useCheckPop(badge === "check");
  const open = badge === "log";
  return (
    <View pointerEvents={busy ? "none" : "auto"} style={[styles.card, { width }, busy || badge === "none" ? styles.dim : null]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${meal.title}, ${slotLabel(meal.slot)}, ${meal.kcal} kcal`}
        accessibilityHint="Opens the recipe. Long press for swap and delete"
        onPress={() => onOpen(meal)}
        onLongPress={() => onMenu(meal)}
        style={styles.copy}
      >
        <Tag label={slotLabel(meal.slot)} />
        <Txt role="subhead" numberOfLines={2} style={styles.title}>
          {meal.title}
        </Txt>
        <Txt role="bodySm" ink="muted" numberOfLines={1}>
          {meal.fit === "approx" ? "About " : ""}
          {meal.kcal.toLocaleString("en-US")} kcal
        </Txt>
      </Pressable>
      {open ? (
        <Button variant="secondary" size="md" label={FUEL.log} accessibilityLabel={`Log ${meal.title}`} onPress={() => onLog(meal)} />
      ) : (
        <View style={styles.status}>
          {badge === "check" ? (
            <Animated.View style={pop}>
              <Tag tone="lime" label="Logged" icon={<Check size={12} color={tone.onAccent} strokeWidth={3} />} />
            </Animated.View>
          ) : (
            <Tag label="Skipped" />
          )}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    gap: grid.x3,
    borderRadius: radii.tile,
    padding: grid.x4,
    backgroundColor: tone.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: tone.hairline,
  },
  dim: { opacity: 0.6 },
  copy: { gap: grid.x2 },
  // Two lines reserved, so a one-line name does not make a shorter card.
  title: { minHeight: text.subhead.lineHeight * 2 },
  status: { height: 48, justifyContent: "center" },
});
