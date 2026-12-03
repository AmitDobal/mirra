import { memo } from "react";
import { ScrollView, StyleSheet } from "react-native";

import { ALERTS } from "@/content/alerts";
import { grid, layout } from "@/theme/r5";
import { Chip } from "@/ui/kit";

import { FILTER_CHIPS } from "./alert-meta";
import type { AlertFilter } from "./alert-model";

type Props = {
  readonly value: AlertFilter;
  readonly onChange: (f: AlertFilter) => void;
};

/**
 * Filter rail (r5): kit chips, lime = selected, spring on select. The rail bleeds to the
 * screen edge, so a cut chip reads as "more" (audit A-12, rail rule L-7).
 */
export const AlertFilters = memo(({ value, onChange }: Props) => (
  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.scroll} contentContainerStyle={styles.row}>
    {FILTER_CHIPS.map((chip) => (
      <Chip
        key={chip.id}
        label={chip.label}
        accessibilityLabel={ALERTS.filterA11y(chip.label)}
        selected={chip.id === value}
        onPress={() => onChange(chip.id)}
      />
    ))}
  </ScrollView>
));
AlertFilters.displayName = "AlertFilters";

const styles = StyleSheet.create({
  scroll: { flexGrow: 0, marginHorizontal: -layout.margin },
  row: { gap: grid.x2, paddingHorizontal: layout.margin },
});
