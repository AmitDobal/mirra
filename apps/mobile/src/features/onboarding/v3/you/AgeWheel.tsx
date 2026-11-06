import { memo, useMemo } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated from "react-native-reanimated";

import { color, font, radius, type } from "@/theme/tokens";

import { NumberStepper } from "../NumberStepper";
import { useScreenReader } from "../use-screen-reader";
import { useSnapScroll } from "./use-snap-scroll";
import { AGE_MAX, AGE_MIN, clampAge, wheelTier } from "./you-models";

const ROW = 52;
const VISIBLE = 5;
const PILL_H = 64;
const WIDTH = 220;

type Props = {
  readonly value: number;
  readonly unit: string;
  readonly onChange: (age: number) => void;
};

/**
 * Stitch s05d age wheel: 52 pt rows, the selected value display-lg in a 220×64 surface-high
 * pill, neighbours fade by distance. Snap scroll on the UI thread; a tap on a row selects it.
 * Screen reader on: the − / + stepper fallback (arch §4.4).
 */
export const AgeWheel = ({ value, unit, onChange }: Props) => {
  const screenReader = useScreenReader();
  const ages = useMemo(() => Array.from({ length: AGE_MAX - AGE_MIN + 1 }, (_, i) => AGE_MIN + i), []);
  const snap = useSnapScroll({
    horizontal: false,
    step: ROW,
    count: ages.length,
    index: clampAge(value) - AGE_MIN,
    onIndex: (i) => onChange(AGE_MIN + i),
  });

  if (screenReader) {
    return (
      <NumberStepper
        name="age"
        value={`${value}`}
        unit={unit}
        onStep={(dir) => onChange(clampAge(value + dir))}
      />
    );
  }

  return (
    <View style={styles.root}>
      <View pointerEvents="none" style={styles.pill} />
      <Animated.ScrollView
        ref={snap.ref}
        onScroll={snap.onScroll}
        scrollEventThrottle={16}
        onContentSizeChange={snap.onContentSizeChange}
        snapToInterval={ROW}
        decelerationRate="fast"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        {ages.map((age) => (
          <Row
            key={age}
            age={age}
            unit={unit}
            tier={wheelTier(age, value)}
            onPress={() => snap.scrollToIndex(age - AGE_MIN)}
          />
        ))}
      </Animated.ScrollView>
    </View>
  );
};

const Row = memo(function Row({
  age,
  unit,
  tier,
  onPress,
}: {
  readonly age: number;
  readonly unit: string;
  readonly tier: 0 | 1 | 2;
  readonly onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={tier === 0 ? `${age} ${unit}` : `${age}`}
      accessibilityState={{ selected: tier === 0 }}
      onPress={onPress}
      style={styles.row}
    >
      <Text style={tier === 0 ? styles.center : tier === 1 ? styles.near : styles.far}>{age}</Text>
      {tier === 0 ? <Text style={styles.unit}>{unit}</Text> : null}
    </Pressable>
  );
});

const styles = StyleSheet.create({
  root: { alignSelf: "center", width: WIDTH, height: ROW * VISIBLE, marginTop: 16 },
  pill: {
    position: "absolute",
    left: 0,
    right: 0,
    top: ROW * 2 - (PILL_H - ROW) / 2,
    height: PILL_H,
    borderRadius: radius.full,
    backgroundColor: color.surfaceContainerHigh,
  },
  content: { paddingVertical: ROW * 2 },
  row: { height: ROW, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  center: {
    fontFamily: font.display,
    fontSize: type.displayLg.size,
    lineHeight: type.displayLg.line,
    color: color.onSurface,
  },
  unit: { paddingTop: 8, fontFamily: font.bodyMedium, fontSize: 14, lineHeight: 20, color: color.onSurfaceVariant },
  near: { fontFamily: font.headlineSemi, fontSize: 22, color: color.outline },
  far: { fontFamily: font.headlineSemi, fontSize: 18, color: color.outlineVariant },
});
