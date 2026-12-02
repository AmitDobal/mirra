import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated from "react-native-reanimated";

import { COMPLETE, RPE_INFO, RPE_WORDS } from "@/content/workout-copy";
import { haptics } from "@/lib/haptics";
import { color, radius } from "@/theme/tokens";
import { sx } from "@/theme/sx";
import { CapsLabel } from "@/ui/CapsLabel";
import { useSelectSpring } from "@/ui/motion";
import { InfoButton } from "@/ui/visual";

import { rpeTone, type RpeTone } from "./complete-model";

const STEPS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const;

/** Lime ramps up to the pick (s64; README: 1–3 at lime 50%), pick lavender, rest dark. */
const FILL: Record<RpeTone, string> = {
  selected: "bg-secondary",
  off: "bg-surface-container-high",
  lime50: "bg-primary-fixed/50",
  lime60: "bg-primary-fixed/60",
  lime80: "bg-primary-fixed/80",
  lime: "bg-primary-fixed",
};

const Segment = ({ n, rpe, onPick }: { n: number; rpe: number | null; onPick: (n: number) => void }) => {
  const tone = rpeTone(n, rpe);
  const selected = tone === "selected";
  const spring = useSelectSpring(selected);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`RPE ${n}`}
      accessibilityState={{ selected }}
      onPress={() => onPick(n)}
      style={styles.hit}
    >
      <Animated.View
        style={[styles.seg, sx(FILL[tone]), selected ? styles.picked : null, spring]}
      />
    </Pressable>
  );
};

type Props = {
  readonly rpe: number | null;
  readonly onPick: (n: number) => void;
};

/** s64 "How hard?": 10-step scale, one big number + word; the scale meaning sits behind `(i)`. */
export const RpeScale = ({ rpe, onPick }: Props) => {
  const pick = (n: number) => {
    if (n !== rpe) haptics.select();
    onPick(n);
  };
  return (
    <View style={sx("rounded-md border border-surface-container-high bg-surface-container-low p-4")}>
      <View style={sx("mb-1 flex-row items-center justify-between")}>
        <View style={sx("flex-row items-center gap-1.5")}>
          <CapsLabel>{COMPLETE.howHard}</CapsLabel>
          <InfoButton text={RPE_INFO} accessibilityLabel="What the scale means" />
        </View>
        <View style={sx("min-h-8 flex-row items-baseline gap-1.5")}>
          <Text style={sx("font-headline text-headline-md text-on-surface")}>{rpe ?? "–"}</Text>
          {rpe != null ? (
            <Text style={sx("font-label text-label-md text-secondary")}>{RPE_WORDS[rpe]}</Text>
          ) : null}
        </View>
      </View>
      <View style={sx("flex-row items-center gap-1.5")}>
        {STEPS.map((n) => (
          <Segment key={n} n={n} rpe={rpe} onPick={pick} />
        ))}
      </View>
      <View style={sx("flex-row justify-between px-1")}>
        <Text style={sx("font-label text-label-md text-outline")}>1</Text>
        <Text style={sx("font-label text-label-md text-outline")}>10</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  /** 44 pt touch height around a 32 pt segment (40 pt when picked). */
  hit: { flex: 1, height: 44, justifyContent: "center" },
  seg: { height: 32, borderRadius: radius.sm },
  picked: { height: 40, borderWidth: 2, borderColor: color.onSurface },
});
