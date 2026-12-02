import {
  Camera,
  Dumbbell,
  MessageSquare,
  Mic,
  RefreshCcw,
  type LucideIcon,
} from "lucide-react-native";
import { StyleSheet, Text, View } from "react-native";

import { onboardingCopy } from "@/content/onboarding";
import { sx } from "@/theme/sx";
import { color, font } from "@/theme/tokens";

type Benefit = (typeof onboardingCopy.paywall.benefits)[number];

const ICONS: Record<Benefit["id"], LucideIcon> = {
  aiTrainer: Mic,
  workouts: Dumbbell,
  mealSnap: Camera,
  coachChat: MessageSquare,
  rebuilds: RefreshCcw,
};

const TILE = "flex-row items-center rounded-[24px] border border-surface-container-high bg-surface-container-low";

const IconDot = ({ id }: { readonly id: Benefit["id"] }) => {
  const Icon = ICONS[id];
  return (
    <View style={sx("h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface-container")}>
      <Icon color={color.primaryFixed} size={16} strokeWidth={2} />
    </View>
  );
};

/** 2×2 tile: icon dot, bold title, lime number line (s72 64 pt, radius 24). */
const Tile = ({ b }: { readonly b: Benefit }) => (
  <View
    accessible
    accessibilityLabel={`${b.title}, ${b.chip}`}
    style={sx(`${TILE} h-[64px] min-w-0 flex-1 gap-[10px] px-3`)}
  >
    <IconDot id={b.id} />
    <View style={sx("min-w-0 flex-1")}>
      <Text numberOfLines={1} style={[sx("text-on-surface"), styles.title]}>
        {b.title}
      </Text>
      <Text numberOfLines={1} style={[sx("mt-[2px] text-primary-fixed"), styles.chip]}>
        {b.chip}
      </Text>
    </View>
  </View>
);

/** S72 benefits: four tiles in a 2×2 grid + one full-width tile with a `Zero guilt` pill. */
export const PaywallFeatureList = () => {
  const [a, b, c, d, wide] = onboardingCopy.paywall.benefits;
  return (
    <View style={sx("gap-2")}>
      <View style={sx("flex-row gap-2")}>
        <Tile b={a} />
        <Tile b={b} />
      </View>
      <View style={sx("flex-row gap-2")}>
        <Tile b={c} />
        <Tile b={d} />
      </View>
      <View
        accessible
        accessibilityLabel={`${wide.title}, ${wide.chip}`}
        style={sx(`${TILE} h-[58px] justify-between px-[14px]`)}
      >
        <View style={sx("min-w-0 flex-1 flex-row items-center gap-[10px]")}>
          <IconDot id={wide.id} />
          <Text numberOfLines={1} style={[sx("flex-1 text-on-surface"), styles.wideTitle]}>
            {wide.title}
          </Text>
        </View>
        <View style={sx("rounded-full border border-surface-container-high bg-surface-container px-[10px] py-1")}>
          <Text style={[sx("text-primary-fixed"), styles.pill]}>{wide.chip}</Text>
        </View>
      </View>
    </View>
  );
};

// Stitch type: 13/11 tile lines, 14 wide title, 12 pill (Space Grotesk bold / semibold).
const styles = StyleSheet.create({
  title: { fontFamily: font.headline, fontSize: 13, lineHeight: 16 },
  chip: { fontFamily: font.label, fontSize: 11, lineHeight: 14, letterSpacing: 0.28 },
  wideTitle: { fontFamily: font.headline, fontSize: 14, lineHeight: 18 },
  pill: { fontFamily: font.label, fontSize: 12, lineHeight: 16 },
});
