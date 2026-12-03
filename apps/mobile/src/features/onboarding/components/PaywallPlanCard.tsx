import { Check } from "lucide-react-native";
import { Pressable, StyleSheet, View } from "react-native";
import Animated from "react-native-reanimated";

import { grid, radii, tone } from "@/theme/r5";
import { Tag, Txt } from "@/ui/kit";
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
  /** Lime tag on the card's top edge ("Best value · 48% off"); derived, never typed in. */
  readonly badge?: string | null;
  readonly selected: boolean;
  readonly onSelect: () => void;
};

const CARD_H = 68;
const RADIO = 24;
/**
 * The 28 pt tag rides the card's top edge: 20 pt above it, 8 pt inside, which is above the
 * first text line (two 20 pt lines centred in 68 pt start at 13 pt). It never covers the price.
 */
export const PAYWALL_BADGE_RISE = 20;

/**
 * Plan card (r5): a 68 pt radio row. The border is always 2 pt (card colour, lime when
 * selected), so selecting never moves anything. Motion: press scale 0.97, check spring on
 * select, price digit roll when store prices land.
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
        style={[styles.card, selected ? styles.on : null]}
      >
        {selected ? (
          <Animated.View style={[styles.radio, styles.radioOn, spring]}>
            <Check color={tone.onAccent} size={14} strokeWidth={3} />
          </Animated.View>
        ) : (
          <View style={[styles.radio, styles.radioOff]} />
        )}
        <View style={styles.copy}>
          <Txt role="subhead" numberOfLines={1}>
            {title}
          </Txt>
          {note ? (
            <Txt role="bodySm" ink="muted" numberOfLines={1}>
              {note}
            </Txt>
          ) : null}
        </View>
        <Animated.View style={[styles.price, roll]}>
          <Txt role="subhead" style={styles.tabular}>
            {price}
            {unit}
          </Txt>
          {perMonth ? (
            <Txt role="bodySm" ink="accent" style={styles.tabular}>
              {perMonth}
            </Txt>
          ) : null}
        </Animated.View>
      </Pressable>
      {badge ? (
        <View pointerEvents="none" style={styles.badge}>
          <Tag tone="lime" label={badge} />
        </View>
      ) : null}
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  card: {
    height: CARD_H,
    flexDirection: "row",
    alignItems: "center",
    gap: grid.x3,
    paddingHorizontal: grid.x4,
    borderRadius: radii.tile,
    borderWidth: 2,
    borderColor: tone.card,
    backgroundColor: tone.card,
  },
  on: { borderColor: tone.accent },
  radio: { width: RADIO, height: RADIO, borderRadius: radii.pill, alignItems: "center", justifyContent: "center" },
  radioOn: { backgroundColor: tone.accent },
  radioOff: { borderWidth: 2, borderColor: tone.field },
  copy: { minWidth: 0, flex: 1 },
  price: { alignItems: "flex-end" },
  tabular: { fontVariant: ["tabular-nums"] },
  badge: { position: "absolute", top: -PAYWALL_BADGE_RISE, right: grid.x4 },
});
