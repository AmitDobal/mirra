import { StyleSheet, Text, View } from "react-native";

import { color, font, radius, space, type } from "@/theme/tokens";

import type { WeekHero, WeekRow } from "../week-reveal-view";
import { RevealRise } from "./RevealRise";

type Props = {
  readonly hero: WeekHero | null;
  readonly rows: readonly WeekRow[];
  /** Card start delays [hero, row1, row2], or null for the static final state. */
  readonly delays: readonly number[] | null;
  readonly durationMs: number;
  readonly rise: number;
};

/** S12c plan cards: lime hero (first workout) + two workout rows; each rises 12 pt on arrival. */
export const WeekRevealPlan = ({ hero, rows, delays, durationMs, rise }: Props) => (
  <View>
    {hero ? (
      <RevealRise delay={delays?.[0]} durationMs={durationMs} rise={rise} style={styles.heroWrap}>
        <View accessible accessibilityLabel={`${hero.day}, ${hero.title}, ${hero.meta}`} style={styles.hero}>
          <Text style={styles.heroDay}>{hero.day.toUpperCase()}</Text>
          <View>
            <Text numberOfLines={1} style={styles.heroTitle}>
              {hero.title}
            </Text>
            <Text style={styles.heroMeta}>{hero.meta}</Text>
          </View>
        </View>
      </RevealRise>
    ) : null}
    {rows.map((r, i) => (
      <RevealRise key={r.id} delay={delays?.[i + 1]} durationMs={durationMs} rise={rise} style={styles.rowWrap}>
        <View accessible accessibilityLabel={`${r.title}, ${r.mins}`} style={styles.row}>
          <Text numberOfLines={1} style={styles.rowTitle}>
            {r.title}
          </Text>
          <View style={styles.minsPill}>
            <Text style={styles.mins}>{r.mins}</Text>
          </View>
        </View>
      </RevealRise>
    ))}
  </View>
);

const styles = StyleSheet.create({
  heroWrap: { marginTop: space.lg },
  hero: {
    height: 150,
    padding: space.lg,
    borderRadius: radius.md,
    backgroundColor: color.primaryFixed,
    justifyContent: "space-between",
  },
  heroDay: {
    fontFamily: font.labelBold,
    fontSize: type.labelCaps.size,
    lineHeight: type.labelCaps.line,
    letterSpacing: type.labelCaps.size * type.labelCaps.tracking,
    color: color.onPrimaryFixed,
  },
  heroTitle: {
    fontFamily: font.headline,
    fontSize: type.headlineLg.size,
    lineHeight: type.headlineLg.line,
    color: color.onPrimaryFixed,
  },
  heroMeta: {
    marginTop: space.xs,
    fontFamily: font.bodySemi,
    fontSize: type.bodyMd.size,
    lineHeight: type.bodyMd.line,
    color: color.onPrimaryFixed,
    opacity: 0.8,
  },
  rowWrap: { marginTop: 12 },
  row: {
    height: 64,
    paddingHorizontal: space.lg,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: color.surfaceContainerHigh,
    backgroundColor: color.surfaceContainerLow,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: space.sm,
  },
  rowTitle: {
    flexShrink: 1,
    fontFamily: font.label,
    fontSize: type.headlineSm.size,
    lineHeight: type.headlineSm.line,
    color: color.onSurface,
  },
  minsPill: { borderRadius: radius.full, backgroundColor: color.surfaceContainerHigh, paddingHorizontal: 14, paddingVertical: 6 },
  mins: { fontFamily: font.label, fontSize: type.labelMd.size, lineHeight: type.labelMd.line, color: color.onSurface },
});
