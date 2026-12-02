import { router, type Href } from "expo-router";
import { MessageCircle, Plus, SlidersHorizontal } from "lucide-react-native";
import { Pressable, Text, View } from "react-native";

import { FUEL } from "@/content/fuel";
import { sx } from "@/theme/sx";
import { color } from "@/theme/tokens";
import { CapsLabel } from "@/ui/CapsLabel";

const IconBtn = ({ label, onPress, children }: { readonly label: string; readonly onPress: () => void; readonly children: React.ReactNode }) => (
  <Pressable
    accessibilityRole="button"
    accessibilityLabel={label}
    onPress={onPress}
    style={sx("h-9 w-9 items-center justify-center rounded-full bg-surface-container-high")}
  >
    {children}
  </Pressable>
);

type Props = {
  readonly count: { readonly done: number; readonly total: number } | null;
  readonly canRebalance: boolean;
  readonly generating: boolean;
  readonly onPrefs: () => void;
  readonly onAdd: () => void;
  readonly onRebalance: () => void;
};

/** S50 plan header: title, `n/m` chip, rebalance chip, three icon buttons (prefs, add, coach). */
export const PlanHeader = ({ count, canRebalance, generating, onPrefs, onAdd, onRebalance }: Props) => (
  <View style={sx("mb-space-sm flex-row items-center gap-space-sm")}>
    <Text style={sx("font-headline text-headline-md text-on-surface")} numberOfLines={1}>
      {FUEL.plan}
    </Text>
    {count ? (
      <View style={sx("rounded-full bg-secondary-container px-2 py-0.5")}>
        <Text style={sx("font-label-bold text-label-md text-secondary")}>
          {count.done}/{count.total}
        </Text>
      </View>
    ) : null}
    <View style={sx("flex-1")} />
    {canRebalance ? (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Rebalance rest of day"
        disabled={generating}
        onPress={onRebalance}
        style={sx("rounded-full border border-primary-fixed/40 bg-primary-fixed/15 px-3 py-2")}
      >
        <CapsLabel tone="lime">{generating ? FUEL.updating : FUEL.rebalance}</CapsLabel>
      </Pressable>
    ) : null}
    {count ? (
      <IconBtn label="Food prefs" onPress={onPrefs}>
        <SlidersHorizontal size={18} color={color.onSurface} />
      </IconBtn>
    ) : null}
    <IconBtn label="Add item to today's plan" onPress={onAdd}>
      <Plus size={18} color={color.onSurface} />
    </IconBtn>
    <IconBtn label="Adjust meals with AI" onPress={() => router.push("/(tabs)/plan-chat" as Href)}>
      <MessageCircle size={18} color={color.onSurface} />
    </IconBtn>
  </View>
);
