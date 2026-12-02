import { router } from "expo-router";
import { ChevronLeft } from "lucide-react-native";
import { Image, StyleSheet, Text, View, type ImageSourcePropType } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { EXERCISE_DETAIL as T } from "@/content/exercise-detail";
import { ScrimGradient } from "@/features/checkin/ScrimGradient";
import { color, font, radius, space, type } from "@/theme/tokens";
import { PressCard } from "@/ui/visual";

/** s62 hero: 300 pt full bleed (status bar included), bottom corners r-32. */
const HERO_PT = 300;

type Props = {
  readonly source: ImageSourcePropType;
  readonly name: string;
  /** First chip (muscle) is lavender; the rest are neutral. */
  readonly chips: readonly string[];
};

/** s62 photo hero: back button, then name + chips sitting on the bottom scrim. */
export const DetailHero = ({ source, name, chips }: Props) => {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.hero, { height: Math.max(HERO_PT, insets.top + 256) }]}>
      <Image source={source} style={styles.img} resizeMode="cover" accessibilityIgnoresInvertColors />
      <ScrimGradient id="exercise-detail-hero" />
      <PressCard
        accessibilityLabel={T.back}
        onPress={() => router.back()}
        outerStyle={[styles.backWrap, { top: insets.top + 4 }]}
        style={styles.back}
      >
        <View style={styles.backFill} />
        <ChevronLeft size={20} color={color.onSurface} />
      </PressCard>
      <View style={styles.bottom}>
        <Text style={styles.title} numberOfLines={2} accessibilityRole="header">
          {name}
        </Text>
        {chips.length ? (
          <View style={styles.chips}>
            {chips.map((c, i) => (
              <View key={`${c}-${i}`} style={[styles.chip, i === 0 ? styles.chipMuscle : styles.chipNeutral]}>
                <Text style={[styles.chipText, i === 0 ? styles.chipTextMuscle : null]} numberOfLines={1}>
                  {c}
                </Text>
              </View>
            ))}
          </View>
        ) : null}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  hero: {
    width: "100%",
    overflow: "hidden",
    borderBottomLeftRadius: radius.lg,
    borderBottomRightRadius: radius.lg,
    backgroundColor: color.surfaceContainerLowest,
  },
  img: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, width: "100%", height: "100%" },
  backWrap: { position: "absolute", left: space.margin, zIndex: 2 },
  back: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: color.surfaceContainerHighest,
  },
  backFill: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, backgroundColor: color.surfaceContainerHigh, opacity: 0.9 },
  bottom: { position: "absolute", left: space.margin, right: space.margin, bottom: space.lg, gap: 10 },
  title: {
    fontFamily: font.headline,
    fontSize: type.headlineLg.size,
    lineHeight: type.headlineLg.line,
    letterSpacing: type.headlineLg.tracking * type.headlineLg.size,
    color: color.onSurface,
  },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  chip: { paddingHorizontal: 12, paddingVertical: space.xs, borderRadius: radius.full, borderWidth: 1 },
  chipMuscle: { backgroundColor: color.secondary, borderColor: color.secondary },
  chipNeutral: { backgroundColor: color.surfaceContainerHigh, borderColor: color.surfaceContainerHighest },
  chipText: {
    fontFamily: font.labelBold,
    fontSize: type.labelCaps.size,
    lineHeight: type.labelCaps.line,
    letterSpacing: type.labelCaps.tracking * type.labelCaps.size,
    textTransform: "uppercase",
    color: color.onSurface,
  },
  chipTextMuscle: { color: color.onSecondaryFixed },
});
