import { MessageCircle, MoreHorizontal, Plus, RefreshCw, SlidersHorizontal, Sparkles } from "lucide-react-native";
import { useState, type ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { FUEL } from "@/content/fuel";
import { ENTRY } from "@/content/guide";
import { openAskVolt } from "@/features/coach/open-ask-volt";
import { grid, layout, radii, tone } from "@/theme/r5";
import { Button, ListRow, Sheet, Tag, Txt } from "@/ui/kit";
import { DUR } from "@/ui/motion/motion-tokens";

type Props = {
  readonly count: { readonly done: number; readonly total: number } | null;
  readonly canRebalance: boolean;
  readonly generating: boolean;
  readonly isPro: boolean;
  /** `Build with Volt`: the AI meal plan. The parent sends free accounts to the Pro sheet. */
  readonly onBuild: () => void;
  readonly onPrefs: () => void;
  readonly onAdd: () => void;
  readonly onRebalance: () => void;
};

const Glyph = ({ children }: { readonly children: ReactNode }) => <View style={styles.glyph}>{children}</View>;

/**
 * Plan header: title, `2 of 4` tag, one `More` button, and under them `Build with Volt`
 * (r6: the AI meal plan is no longer hidden in the menu). A free account sees a lilac `Pro`
 * tag next to it and gets the Pro sheet. The menu keeps add, prefs, rebalance and `Ask Volt`.
 * Every AI action runs only from these taps and only for Pro (client check, then server gate).
 */
export const PlanHeader = ({ count, canRebalance, generating, isPro, onBuild, onPrefs, onAdd, onRebalance }: Props) => {
  const [open, setOpen] = useState(false);
  const pick = (run: () => void) => () => {
    setOpen(false);
    // Wait for this sheet to leave: iOS drops a modal presented while another is dismissing.
    setTimeout(run, DUR.enter + 60);
  };
  return (
    <View style={styles.group}>
      <View style={styles.row}>
        <Txt role="heading" header numberOfLines={1} style={styles.title}>
          {FUEL.plan}
        </Txt>
        {count ? <Tag tone="lilac" label={`${count.done} of ${count.total}`} /> : null}
        <View style={styles.flex} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Plan options"
          onPress={() => setOpen(true)}
          style={({ pressed }) => [styles.more, pressed ? styles.pressed : null]}
        >
          <MoreHorizontal size={22} color={tone.text} />
        </Pressable>
        <Sheet visible={open} title="Plan options" onClose={() => setOpen(false)}>
          <ListRow
            leading={<Glyph><Plus size={20} color={tone.text} /></Glyph>}
            title="Add a meal"
            sub="Type it in yourself"
            accessibilityLabel="Add item to today's plan"
            onPress={pick(onAdd)}
          />
          <ListRow
            leading={<Glyph><SlidersHorizontal size={20} color={tone.text} /></Glyph>}
            title="Food preferences"
            sub="Diet, cuisines, foods to avoid"
            accessibilityLabel="Food prefs"
            onPress={pick(onPrefs)}
          />
          {canRebalance ? (
            <ListRow
              leading={<Glyph><RefreshCw size={20} color={tone.text} /></Glyph>}
              title={generating ? "Rebalancing" : "Rebalance my day"}
              sub="Pro · fits the meals left to your target"
              accessibilityLabel="Rebalance rest of day"
              onPress={pick(() => (generating ? undefined : onRebalance()))}
            />
          ) : null}
          <ListRow
            leading={<Glyph><MessageCircle size={20} color={tone.text} /></Glyph>}
            title={ENTRY.askVolt}
            sub="Pro · change meals by chat"
            accessibilityLabel="Adjust meals with AI"
            onPress={pick(openAskVolt)}
          />
        </Sheet>
      </View>
      <View style={styles.build}>
        <Button
          variant="secondary"
          size="md"
          inline
          label={FUEL.buildWithVolt}
          accessibilityLabel={isPro ? FUEL.buildWithVolt : `${FUEL.buildWithVolt}, ${ENTRY.pro}`}
          iconLeading
          icon={<Sparkles size={16} color={tone.text} />}
          loading={generating}
          onPress={onBuild}
        />
        {isPro ? null : <Tag tone="lilac" label={ENTRY.pro} />}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  group: { gap: grid.x2 },
  build: { flexDirection: "row", alignItems: "center", gap: grid.x2 },
  row: { minHeight: layout.tapMin, flexDirection: "row", alignItems: "center", gap: grid.x2 },
  title: { flexShrink: 1 },
  flex: { minWidth: 0, flex: 1 },
  more: {
    width: layout.tapMin,
    height: layout.tapMin,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.pill,
    backgroundColor: tone.cardRaised,
  },
  pressed: { opacity: 0.7 },
  glyph: {
    width: layout.control,
    height: layout.control,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.pill,
    backgroundColor: tone.cardRaised,
  },
});
