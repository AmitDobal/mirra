import { Ban, Clock, Dumbbell, Heart, Leaf, MilkOff, type LucideIcon } from "lucide-react-native";
import { memo } from "react";
import { StyleSheet, View } from "react-native";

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
  readonly center?: boolean;
};

/** Quick asks: kit chips that wrap, under Volt's question. */
export const QuickAsks = memo(({ onAsk, disabled, center = false }: Props) => (
  <View style={[styles.wrap, center ? styles.center : null]}>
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
  </View>
));
QuickAsks.displayName = "QuickAsks";

const styles = StyleSheet.create({
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: grid.x2 },
  center: { justifyContent: "center" },
});
