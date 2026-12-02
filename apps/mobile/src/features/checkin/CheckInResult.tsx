import { useEffect, useRef, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import Animated from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { CHECKIN_RESULT } from "@/content/checkin";
import { openRebuild } from "@/features/coach/open-rebuild";
import { useTodayStore } from "@/features/today/today-store";
import { color, font, radius, space, type } from "@/theme/tokens";
import { entrance, useReducedMotion } from "@/ui/motion";
import { CountUpText, PressCard, StatTile } from "@/ui/visual";

import { CloseButton, VoltRow } from "./CheckInChrome";
import { SHORT_MINUTES } from "./checkin-logic";
import { useCheckInStore } from "./checkin-store";
import { ChangeCard, ModePills, StatusChips } from "./ResultParts";
import { fatigueBarPct, isAutoApplied, resultLine, signedPct, statusChips } from "./result-model";

type Props = {
  /** Leave the flow (Today). Looks good, Keep original and the X all end here. */
  readonly onDone: () => void;
};

const pct = (n: number) => `${n}%`;

/** s68 — Volt says the change in 2 words; before → after, three options, two impact tiles. */
export const CheckInResult = ({ onDone }: Props) => {
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const result = useCheckInStore((s) => s.result);
  const chooseMode = useCheckInStore((s) => s.chooseMode);
  const keepOriginal = useCheckInStore((s) => s.keepOriginal);
  const planned = useTodayStore((s) => s.workout?.durationMin ?? null);
  const line = result ? resultLine(result.mode, result.diff) : "";
  // Volt celebrates on arrival and again when a pick changes the outcome line.
  const [cheer, setCheer] = useState(0);
  const lastLine = useRef(line);
  useEffect(() => {
    if (line === lastLine.current) return;
    lastLine.current = line;
    setCheer((n) => n + 1);
  }, [line]);

  if (!result) return null;
  const { inputs, mode, suggested, diff } = result;
  const shortMin = planned != null ? Math.min(SHORT_MINUTES, planned) : SHORT_MINUTES;

  const handleKeepOriginal = () => {
    keepOriginal();
    onDone();
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top + space.sm }]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <CloseButton label={CHECKIN_RESULT.close} onPress={onDone} />
        <VoltRow text={line} state="celebrate" trigger={cheer} />
        <Animated.View entering={entrance(0, reduced)}>
          <StatusChips chips={statusChips(inputs)} auto={isAutoApplied(mode, suggested, diff)} />
        </Animated.View>
        {diff ? (
          <>
            <Animated.View entering={entrance(1, reduced)} style={styles.gapLg}>
              <ChangeCard diff={diff} />
            </Animated.View>
            <Animated.View entering={entrance(2, reduced)} style={styles.gap}>
              <ModePills mode={mode} shortMin={shortMin} onChange={chooseMode} />
            </Animated.View>
            <Animated.View entering={entrance(3, reduced)} style={[styles.gap, styles.tiles]}>
              <StatTile
                label={CHECKIN_RESULT.volume}
                value={<CountUpText value={diff.volumeMatchPct} format={pct} style={styles.metric} />}
                unit=""
                pct={diff.volumeMatchPct}
              />
              <StatTile
                label={CHECKIN_RESULT.fatigue}
                value={<CountUpText value={diff.fatiguePct} format={signedPct} style={styles.metric} />}
                unit=""
                pct={fatigueBarPct(diff.fatiguePct)}
                barTone="lilac"
              />
            </Animated.View>
          </>
        ) : null}
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + space.sm }]}>
        <PressCard accessibilityLabel={CHECKIN_RESULT.done} onPress={onDone} style={styles.cta}>
          <Text style={styles.ctaText}>{CHECKIN_RESULT.done}</Text>
        </PressCard>
        <View style={styles.links}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={CHECKIN_RESULT.keepOriginal}
            onPress={handleKeepOriginal}
            hitSlop={10}
            style={({ pressed }) => pressed && styles.pressed}
          >
            <Text style={styles.keep}>{CHECKIN_RESULT.keepOriginal}</Text>
          </Pressable>
          {/* Week preview → rebuild preview (S66); free users get the Pro upsell (AMI-183). */}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={CHECKIN_RESULT.week}
            onPress={() => openRebuild("/(tabs)/rebuild")}
            hitSlop={10}
            style={({ pressed }) => pressed && styles.pressed}
          >
            <Text style={styles.week}>{CHECKIN_RESULT.week}</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.surface },
  content: { paddingHorizontal: space.margin, paddingBottom: space.lg, gap: space.md },
  gap: { marginTop: -space.xs },
  gapLg: { marginTop: space.xs },
  tiles: { flexDirection: "row", gap: 12 },
  metric: {
    fontFamily: font.display,
    fontSize: type.headlineLg.size,
    lineHeight: type.headlineLg.line,
    color: color.onSurface,
    fontVariant: ["tabular-nums"],
  },
  footer: { paddingHorizontal: space.margin, paddingTop: space.sm },
  cta: {
    height: 56,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: color.primaryFixed,
  },
  ctaText: { fontFamily: font.labelBold, fontSize: 16, lineHeight: 22, color: color.onPrimaryFixed },
  links: {
    marginTop: 12,
    paddingHorizontal: space.sm,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  pressed: { opacity: 0.7 },
  keep: { fontFamily: font.body, fontSize: type.bodySm.size, lineHeight: type.bodySm.line, color: color.onSurfaceVariant },
  week: { fontFamily: font.labelBold, fontSize: type.labelMd.size, lineHeight: type.labelMd.line, color: color.primaryFixed },
});
