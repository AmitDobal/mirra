import { router, type Href } from "expo-router";
import { MessageCircle, Plus, RefreshCw, SlidersHorizontal } from "lucide-react-native";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { FUEL } from "@/content/fuel";
import { sx } from "@/theme/sx";
import { color } from "@/theme/tokens";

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

/** S50 plan header: title, `n/m` chip, lime rebalance button (open meals only), prefs, add, coach. */
export const PlanHeader = ({ count, canRebalance, generating, onPrefs, onAdd, onRebalance }: Props) => (
  <View style={sx("mb-3 flex-row items-center gap-1.5")}>
    <Text style={[sx("font-headline text-headline-md text-on-surface"), styles.title]} numberOfLines={1}>
      {FUEL.plan}
    </Text>
    {count ? (
      <View style={sx("rounded-full bg-secondary px-[10px] py-[2px]")}>
        <Text style={sx("font-label-bold text-label-md text-on-secondary-fixed")}>
          {count.done}/{count.total}
        </Text>
      </View>
    ) : null}
    <View style={sx("min-w-0 flex-1")} />
    {canRebalance ? (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={generating ? "Rebalancing rest of day" : "Rebalance rest of day"}
        accessibilityState={{ disabled: generating, busy: generating }}
        disabled={generating}
        onPress={onRebalance}
        style={[
          sx("h-9 w-9 items-center justify-center rounded-full border border-primary-fixed/40 bg-primary-fixed/15"),
          generating ? styles.busy : null,
        ]}
      >
        <RefreshCw size={17} color={color.primaryFixed} />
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

const styles = StyleSheet.create({ title: { flexShrink: 1 }, busy: { opacity: 0.5 } });
