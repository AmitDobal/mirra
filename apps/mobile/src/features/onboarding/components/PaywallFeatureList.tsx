import { Camera, Dumbbell, MessageSquare, Mic, type LucideIcon } from "lucide-react-native";
import { StyleSheet, View } from "react-native";

import { onboardingCopy } from "@/content/onboarding";
import { grid, radii, tone } from "@/theme/r5";
import { Txt } from "@/ui/kit";

type Benefit = (typeof onboardingCopy.paywall.benefits)[number];

const ICONS: Record<Benefit["id"], LucideIcon> = {
  aiTrainer: Mic,
  workouts: Dumbbell,
  mealSnap: Camera,
  coachChat: MessageSquare,
};

const TILE_H = 56;
const TILE_H_SHORT = 48;

/** One benefit: lime icon, bold title, the number that backs it. Not tappable, so no press state. */
const Tile = ({ b, short }: { readonly b: Benefit; readonly short: boolean }) => {
  const Icon = ICONS[b.id];
  return (
    <View accessible accessibilityLabel={`${b.title}, ${b.chip}`} style={[styles.tile, short ? styles.tileShort : null]}>
      <Icon color={tone.accent} size={20} strokeWidth={2.2} />
      <View style={styles.copy}>
        <Txt role="buttonSm" ink="strong" numberOfLines={1} fit>
          {b.title}
        </Txt>
        <Txt role="caption" numberOfLines={1}>
          {b.chip}
        </Txt>
      </View>
    </View>
  );
};

/** What Pro gives (r5 spec §8): four benefits in a 2×2 grid, 56 pt each (48 pt on a short phone). */
export const PaywallFeatureList = ({ short }: { readonly short: boolean }) => {
  const [a, b, c, d] = onboardingCopy.paywall.benefits;
  return (
    <View style={styles.grid}>
      <View style={styles.row}>
        <Tile b={a} short={short} />
        <Tile b={b} short={short} />
      </View>
      <View style={styles.row}>
        <Tile b={c} short={short} />
        <Tile b={d} short={short} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  grid: { gap: grid.x2 },
  row: { flexDirection: "row", gap: grid.x2 },
  tile: {
    minWidth: 0,
    flex: 1,
    height: TILE_H,
    flexDirection: "row",
    alignItems: "center",
    gap: grid.x3,
    paddingHorizontal: grid.x3,
    borderRadius: radii.thumb,
    backgroundColor: tone.card,
  },
  tileShort: { height: TILE_H_SHORT },
  copy: { minWidth: 0, flex: 1 },
});
