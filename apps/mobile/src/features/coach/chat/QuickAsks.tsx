import { Ban, Clock, Dumbbell, Heart, Leaf, MilkOff, type LucideIcon } from "lucide-react-native";
import { StyleSheet, Text, View } from "react-native";

import { planChatCopy } from "@/content/plan-chat";
import { color, font } from "@/theme/tokens";
import { PressCard } from "@/ui/visual/PressCard";

type AskId = (typeof planChatCopy.quickAsks)[number]["id"];

/** s65 chip icons. Neutral glyphs only (AMI-199: no meat imagery anywhere). */
const ICON: Record<AskId, LucideIcon> = {
  no_cables: Ban,
  dumbbells: Dumbbell,
  shorter: Clock,
  no_dairy: MilkOff,
  veg_dinner: Leaf,
  bench: Heart,
};

type Props = {
  /** Sends the chip's message (rules-based, free). */
  readonly onAsk: (message: string) => void;
  /** A proposal is pending: chips stay drawn (s65) but do nothing. */
  readonly disabled: boolean;
};

/** s65 quick asks: 36 pt icon chips that wrap, under Volt's welcome. */
export const QuickAsks = ({ onAsk, disabled }: Props) => (
  <View style={styles.wrap}>
    {planChatCopy.quickAsks.map((q) => {
      const Icon = ICON[q.id];
      return (
        <PressCard
          key={q.id}
          accessibilityLabel={q.label}
          onPress={disabled ? undefined : () => onAsk(q.message)}
          style={styles.chip}
        >
          <Icon size={16} color={color.onSurfaceVariant} strokeWidth={2} />
          <Text style={styles.label} numberOfLines={1}>
            {q.label}
          </Text>
        </PressCard>
      );
    })}
  </View>
);

const styles = StyleSheet.create({
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    height: 36,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: color.surfaceContainerHigh,
    backgroundColor: color.surfaceContainerLow,
  },
  label: { fontFamily: font.headlineSemi, fontSize: 12, lineHeight: 16, color: color.onSurface },
});
