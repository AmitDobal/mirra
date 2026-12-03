import { CalendarSync, Dumbbell, MessageCircle, Utensils, type LucideIcon } from "lucide-react-native";
import { StyleSheet, View } from "react-native";

import { ENTRY, GUIDE, type EntryId } from "@/content/guide";
import { useIsPro } from "@/stores/pro-access";
import { layout, radii, tone } from "@/theme/r5";
import { Enter, ListRow, Tag } from "@/ui/kit";

import { entryLocked } from "./guide-flag";

export const ENTRY_ICON: Record<EntryId, LucideIcon> = {
  askVolt: MessageCircle,
  rebuild: CalendarSync,
  mealPlan: Utensils,
  myWorkouts: Dumbbell,
};

type Props = {
  readonly onPick: (id: EntryId) => void;
  /** Rows rise in 50 ms apart, starting at this index (the sheet's Volt is index 0). */
  readonly enterFrom?: number;
};

/**
 * The four things Mirra does, as real buttons (spec r6-discoverability §3). Used by the
 * first-run sheet and by You → `How Mirra works`. A free account sees a lilac `Pro` tag on
 * the two AI rows; they stay in place and open the Pro sheet.
 */
export const GuideRows = ({ onPick, enterFrom = 0 }: Props) => {
  const pro = useIsPro();
  return (
    <View style={styles.rows}>
      {GUIDE.rows.map((row, i) => {
        const Icon = ENTRY_ICON[row.id];
        const locked = entryLocked(row.id, pro);
        return (
          <Enter key={row.id} index={enterFrom + i}>
            <ListRow
              leading={
                <View style={styles.icon}>
                  <Icon size={22} color={tone.text} />
                </View>
              }
              title={row.title}
              sub={row.line}
              trailing={locked ? <Tag tone="lilac" label={ENTRY.pro} /> : undefined}
              accessibilityLabel={`${row.title}. ${row.line}${locked ? `. ${ENTRY.pro}` : ""}`}
              onPress={() => onPick(row.id)}
            />
          </Enter>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  rows: { gap: layout.gutter },
  icon: {
    width: layout.control,
    height: layout.control,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.pill,
    backgroundColor: tone.cardRaised,
  },
});
