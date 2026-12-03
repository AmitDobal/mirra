import { StyleSheet, View } from "react-native";

import { grid, layout, radii, tone } from "@/theme/r5";
import { PersonCutout } from "@/features/person/PersonCutout";
import { Card, Tag, Txt, cardInk } from "@/ui/kit";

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

const HERO_H = 152;
const INK = cardInk("lime");

/**
 * Week reveal cards (r5 spec §7.3): the first workout on a lime hero card with the runner
 * cutout, then the next two workouts as rows. Each rises 12 pt on arrival. No plan: nothing
 * is drawn (never an invented workout).
 */
export const WeekRevealPlan = ({ hero, rows, delays, durationMs, rise }: Props) => (
  <View style={styles.root}>
    {hero ? (
      <RevealRise delay={delays?.[0]} durationMs={durationMs} rise={rise}>
        <Card tone="lime" size="hero" style={styles.hero}>
          <View accessible accessibilityLabel={`${hero.day}, ${hero.title}, ${hero.meta}`} style={styles.heroCopy}>
            <Txt role="bodySm" color={INK.muted}>
              {hero.day}
            </Txt>
            <View>
              <Txt role="title" color={INK.strong} numberOfLines={2} fit>
                {hero.title}
              </Txt>
              <Txt role="bodySm" color={INK.muted}>
                {hero.meta}
              </Txt>
            </View>
          </View>
          <PersonCutout name="run" size={HERO_H} style={styles.cutout} />
        </Card>
      </RevealRise>
    ) : null}
    {rows.map((r, i) => (
      <RevealRise key={r.id} delay={delays?.[i + 1]} durationMs={durationMs} rise={rise}>
        <View accessible accessibilityLabel={`${r.title}, ${r.mins}`} style={styles.row}>
          <Txt role="subhead" numberOfLines={1} style={styles.rowTitle}>
            {r.title}
          </Txt>
          {/* Tag aligns itself to the start of its column; the wrapper centres it in the row. */}
          <View>
            <Tag label={r.mins} />
          </View>
        </View>
      </RevealRise>
    ))}
  </View>
);

const styles = StyleSheet.create({
  root: { gap: layout.gutter },
  hero: { height: HERO_H, flexDirection: "row", padding: 0 },
  heroCopy: { flex: 1, padding: grid.x5, justifyContent: "space-between" },
  // The runner bleeds off the card's right edge; the card clips it.
  cutout: { marginRight: -grid.x4, alignSelf: "flex-end" },
  row: {
    minHeight: 64,
    paddingHorizontal: grid.x5,
    borderRadius: radii.tile,
    backgroundColor: tone.card,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: grid.x3,
  },
  rowTitle: { flexShrink: 1 },
});
