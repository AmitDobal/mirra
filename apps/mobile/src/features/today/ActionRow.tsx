import { StyleSheet, View } from "react-native";

import { ENTRY, type EntryId } from "@/content/guide";
import { ENTRY_ICON } from "@/features/guide/GuideRows";
import { entryLocked } from "@/features/guide/guide-flag";
import { grid, layout, tone } from "@/theme/r5";
import { Card, Tag, Txt } from "@/ui/kit";

/** Coach is the Volt bar; these are the other three things a new user could not find. */
const TILES: readonly { readonly id: Exclude<EntryId, "askVolt">; readonly label: string }[] = [
  { id: "rebuild", label: ENTRY.rebuild },
  { id: "mealPlan", label: ENTRY.mealPlan },
  { id: "myWorkouts", label: ENTRY.myWorkouts },
];

type Props = {
  readonly isPro: boolean;
  readonly onPick: (id: EntryId) => void;
};

/**
 * Today action row (spec r6-discoverability §2): three equal tiles, icon above a label that
 * may wrap to two lines. All three are always on screen, never a scrolling rail. For a free
 * account `Rebuild week` carries a lilac `Pro` tag in its corner and opens the Pro sheet;
 * the other two open working no-AI screens and carry no tag.
 */
export const ActionRow = ({ isPro, onPick }: Props) => (
  <View style={styles.row}>
    {TILES.map(({ id, label }) => {
      const Icon = ENTRY_ICON[id];
      const locked = entryLocked(id, isPro);
      return (
        <Card key={id} onPress={() => onPick(id)} accessibilityLabel={locked ? `${label}, ${ENTRY.pro}` : label} style={styles.cell}>
          <View style={styles.tile}>
            <View style={styles.top}>
              <Icon size={24} color={tone.text} />
              {locked ? <Tag tone="lilac" label={ENTRY.pro} /> : null}
            </View>
            <Txt role="buttonSm" numberOfLines={2}>
              {label}
            </Txt>
          </View>
        </Card>
      );
    })}
  </View>
);

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: layout.gutter },
  cell: { flex: 1 },
  // 88 pt tile = 56 pt of content inside the card's 16 pt padding.
  tile: { minHeight: 56, justifyContent: "space-between", gap: grid.x2 },
  top: { minHeight: 28, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
});
