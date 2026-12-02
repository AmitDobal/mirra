import { Check } from "lucide-react-native";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated from "react-native-reanimated";

import { sx } from "@/theme/sx";
import { color, font } from "@/theme/tokens";
import { useDigitRoll, usePressScale, useSelectSpring } from "@/ui/motion/micro";

type PaywallPlanCardProps = {
  readonly title: string;
  /** Price + billing period, shown together ("$79.99" + "/yr"). */
  readonly price: string;
  readonly unit: string;
  /** Spoken period for VoiceOver ("per year"). */
  readonly unitSpoken: string;
  /** Lime per-month line under the price ("$6.67/mo"), annual only. */
  readonly perMonth?: string | null;
  /** Trial line under the title ("7 days free"); null when the plan has no free trial. */
  readonly note?: string | null;
  /** Floating lime pill ("Best value · 48% off"); derived, never typed in. */
  readonly badge?: string | null;
  readonly selected: boolean;
  readonly onSelect: () => void;
};

/**
 * S72 plan card (radius 24): selected = 2 pt lime border + lime check, else 1 pt hairline +
 * empty ring. Padding drops 1 pt when the border grows so the card never shifts.
 * Motion: press scale 0.97, check spring on select, price digit roll when store prices land.
 */
export const PaywallPlanCard = ({
  title,
  price,
  unit,
  unitSpoken,
  perMonth,
  note,
  badge,
  selected,
  onSelect,
}: PaywallPlanCardProps) => {
  const press = usePressScale();
  const spring = useSelectSpring(selected);
  const roll = useDigitRoll(`${price}${perMonth ?? ""}`);
  const big = Boolean(perMonth);
  const spoken = [title, `${price} ${unitSpoken}`, note, badge].filter(Boolean).join(", ");

  return (
    <Animated.View style={press.style}>
      <Pressable
        accessibilityRole="radio"
        accessibilityLabel={spoken}
        accessibilityState={{ selected, checked: selected }}
        onPress={onSelect}
        onPressIn={press.onPressIn}
        onPressOut={press.onPressOut}
        style={[
          sx("flex-row items-center justify-between rounded-[24px] bg-surface-container-low"),
          selected ? styles.on : styles.off,
        ]}
      >
        {badge ? (
          <View style={[sx("absolute rounded-full bg-primary-fixed px-[10px]"), styles.badge]}>
            <Text style={[sx("uppercase text-on-primary-fixed"), styles.badgeText]}>{badge}</Text>
          </View>
        ) : null}
        <View style={sx("min-w-0 flex-1 flex-row items-center gap-3")}>
          {selected ? (
            <Animated.View
              style={[sx("h-6 w-6 items-center justify-center rounded-full bg-primary-fixed"), spring]}
            >
              <Check color={color.onPrimaryFixed} size={14} strokeWidth={3} />
            </Animated.View>
          ) : (
            <View style={[sx("h-6 w-6 rounded-full border-outline-variant"), styles.ring]} />
          )}
          <View style={sx("min-w-0 flex-1")}>
            <Text numberOfLines={1} style={[sx("text-on-surface"), styles.title]}>
              {title}
            </Text>
            {note ? (
              <Text numberOfLines={1} style={[sx("font-body text-xs text-on-surface-variant")]}>
                {note}
              </Text>
            ) : null}
          </View>
        </View>
        <Animated.View style={[sx("items-end pl-space-sm"), roll]}>
          <Text style={[sx("text-on-surface"), big ? styles.priceBig : styles.price]}>
            {price}
            {unit}
          </Text>
          {perMonth ? <Text style={[sx("mt-1 text-primary-fixed"), styles.perMonth]}>{perMonth}</Text> : null}
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
};

const tabular = { fontVariant: ["tabular-nums" as const] };

const styles = StyleSheet.create({
  on: { borderWidth: 2, borderColor: color.primaryFixed, padding: 13 },
  off: { borderWidth: 1, borderColor: color.surfaceContainerHigh, padding: 14 },
  ring: { borderWidth: 2 },
  // Stitch `absolute -top-2.5 left-4 py-0.5 text-[10px] font-bold tracking-wider`.
  badge: { top: -10, left: 16, paddingVertical: 2 },
  badgeText: { fontFamily: font.labelBold, fontSize: 10, lineHeight: 14, letterSpacing: 0.5 },
  title: { fontFamily: font.headline, fontSize: 16, lineHeight: 20 },
  priceBig: { fontFamily: font.headline, fontSize: 20, lineHeight: 22, ...tabular },
  price: { fontFamily: font.headline, fontSize: 16, lineHeight: 20, ...tabular },
  perMonth: { fontFamily: font.label, fontSize: 12, lineHeight: 16, ...tabular },
});
