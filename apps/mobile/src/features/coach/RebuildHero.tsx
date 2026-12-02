import { ArrowDown, Check, Moon, X } from "lucide-react-native";
import { StyleSheet, Text, View } from "react-native";
import Animated, { ZoomIn } from "react-native-reanimated";

import { rebuildCopy as t } from "@/content/rebuild";
import { color, font } from "@/theme/tokens";
import { useReducedMotion } from "@/ui/motion";

import type { DotKind, StripDay } from "./rebuild-view";

const DOT = 24;
const LABEL_W = 36;
const MORPH_STAGGER_MS = 40;
const MORPH_MS = 240;

/** One s66 dot: done (dark + lime check), moved (✕ ring), rest (moon), session (dark), free (faint). */
const Dot = ({ kind }: { readonly kind: DotKind }) => {
  switch (kind) {
    case "done":
      return (
        <View style={[styles.dot, styles.dark]}>
          <Check size={13} color={color.primaryFixed} strokeWidth={3} />
        </View>
      );
    case "moved":
      return (
        <View style={[styles.dot, styles.ring]}>
          <X size={13} color={color.onPrimaryFixed} strokeWidth={2.5} />
        </View>
      );
    case "rest":
      return (
        <View style={styles.dot}>
          <Moon size={13} color={color.onPrimaryFixed} fill={color.onPrimaryFixed} />
        </View>
      );
    case "session":
      return <View style={[styles.dot, styles.dark]} />;
    case "free":
      return <View style={[styles.dot, styles.dark, styles.faint]} />;
  }
};

const stripLabel = (days: readonly StripDay[]): string =>
  days
    .map((d) => {
      const name = t.dayNames[d.index] ?? "";
      return d.old === d.next ? `${name} ${t.dot[d.next]}` : `${name} ${t.dot[d.old]} to ${t.dot[d.next]}`;
    })
    .join(", ");

type Props = {
  readonly moved: number;
  readonly days: readonly StripDay[];
};

/** s66 lime hero: `WEEK REBUILT` chip, `2 days moved`, old → new week dot strips. */
export const RebuildHero = ({ moved, days }: Props) => {
  const reduced = useReducedMotion();
  return (
    <View style={styles.hero}>
      <View style={styles.chip}>
        <Text style={styles.chipText}>{t.heroChip}</Text>
      </View>
      <Text style={styles.title} accessibilityRole="header">
        {moved > 0 ? t.moved(moved) : t.noMoves}
      </Text>
      <View style={styles.strip} accessible accessibilityLabel={stripLabel(days)}>
        <View style={styles.row}>
          <View style={styles.label} />
          {days.map((d) => (
            <Text key={d.date} style={[styles.day, d.isToday && styles.today]}>
              {t.dayInitials[d.index]}
            </Text>
          ))}
        </View>
        <View style={styles.row}>
          <Text style={[styles.label, styles.oldLabel]}>{t.oldRow}</Text>
          {days.map((d) => (
            <View key={d.date} style={styles.cell}>
              <Dot kind={d.old} />
            </View>
          ))}
        </View>
        <View style={styles.row}>
          <View style={styles.label}>
            <ArrowDown size={14} color={color.onPrimaryFixed} strokeWidth={2.5} />
          </View>
          {days.map((d) => (
            <Animated.View
              key={d.date}
              style={styles.cell}
              // Dots morph in once with the result (spec §5); reduced motion: final state.
              entering={reduced ? undefined : ZoomIn.delay(d.index * MORPH_STAGGER_MS).duration(MORPH_MS)}
            >
              <Dot kind={d.next} />
            </Animated.View>
          ))}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  hero: { gap: 16, padding: 20, borderRadius: 24, backgroundColor: color.primaryFixed },
  chip: {
    alignSelf: "flex-start",
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: color.onPrimaryFixed,
  },
  chipText: {
    fontFamily: font.headlineSemi,
    fontSize: 11,
    lineHeight: 14,
    letterSpacing: 0.88,
    textTransform: "uppercase",
    color: color.primaryFixed,
  },
  title: { fontFamily: font.headline, fontSize: 32, lineHeight: 38, letterSpacing: -0.6, color: color.onPrimaryFixed },
  strip: { marginTop: 8, gap: 10 },
  row: { flexDirection: "row", alignItems: "center" },
  label: { width: LABEL_W, justifyContent: "center" },
  oldLabel: {
    fontFamily: font.headline,
    fontSize: 10,
    lineHeight: 12,
    textTransform: "uppercase",
    color: color.onPrimaryFixed,
    opacity: 0.7,
  },
  day: { flex: 1, textAlign: "center", fontFamily: font.headlineSemi, fontSize: 12, lineHeight: 16, color: color.onPrimaryFixed },
  today: { textDecorationLine: "underline" },
  cell: { flex: 1, alignItems: "center" },
  dot: { width: DOT, height: DOT, borderRadius: DOT / 2, alignItems: "center", justifyContent: "center" },
  dark: { backgroundColor: color.onPrimaryFixed },
  ring: { borderWidth: 1, borderColor: color.onPrimaryFixed },
  faint: { opacity: 0.2 },
});
