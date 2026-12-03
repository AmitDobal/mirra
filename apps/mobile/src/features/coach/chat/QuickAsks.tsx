import { Ban, Clock, Dumbbell, Heart, Leaf, MilkOff, type LucideIcon } from "lucide-react-native";
import { memo } from "react";
import { ScrollView, StyleSheet } from "react-native";

import { planChatCopy } from "@/content/plan-chat";
import { grid, tone } from "@/theme/r5";
import { Chip } from "@/ui/kit";

type AskId = (typeof planChatCopy.quickAsks)[number]["id"];

/** Chip icons. Neutral glyphs only (AMI-199: no meat imagery anywhere). */
const ICON: Record<AskId, LucideIcon> = {
  no_cables: Ban,
  dumbbells: Dumbbell,
  shorter: Clock,
  no_dairy: MilkOff,
  veg_dinner: Leaf,
  bench: Heart,
};

type Props = {
  /** Puts the chip's message in the input (spec §7: chip tap fills the input; Send sends). */
  readonly onAsk: (message: string) => void;
  /** A proposal is pending: chips stay drawn but do nothing. */
  readonly disabled: boolean;
};

/**
 * Quick asks: one row of kit chips above the composer once the chat has started
 * (r6-discoverability §7). A rail, so six chips never push the thread off a small phone.
 */
export const QuickAsks = memo(({ onAsk, disabled }: Props) => (
  <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.rail}>
    {planChatCopy.quickAsks.map((q) => {
      const Icon = ICON[q.id];
      return (
        <Chip
          key={q.id}
          label={q.label}
          disabled={disabled}
          icon={<Icon size={16} color={tone.textMuted} strokeWidth={2} />}
          onPress={() => onAsk(q.message)}
        />
      );
    })}
  </ScrollView>
));
QuickAsks.displayName = "QuickAsks";

const styles = StyleSheet.create({
  rail: { gap: grid.x2 },
});
