import { StyleSheet, View } from "react-native";

import { profileCopy } from "@/content/profile";
import type { CreditsSnapshot } from "@/lib/api/credits";
import { grid, tone } from "@/theme/r5";
import { Button, Sheet, Txt } from "@/ui/kit";

import { creditCostRows, creditsMonthlyLine } from "./you-view";

const c = profileCopy.you.creditsSheet;

type Props = {
  readonly visible: boolean;
  readonly credits: CreditsSnapshot | null;
  readonly onClose: () => void;
};

/**
 * `What a credit buys` (spec r6-discoverability §4, Pro only): the monthly grant and one row
 * per AI action with its cost. Every number is from `GET /v1/credits` (`granted`, `costs`);
 * a cost the server does not report has no row.
 */
export const CreditsSheet = ({ visible, credits, onClose }: Props) => {
  const rows = creditCostRows(credits?.costs);
  return (
    <Sheet visible={visible} title={c.title} onClose={onClose} footer={<Button variant="secondary" label="Close" onPress={onClose} />}>
      <Txt role="body">{creditsMonthlyLine(credits?.granted)}</Txt>
      <View style={styles.rows}>
        {rows.map((row) => (
          <View
            key={row.label}
            accessible
            accessibilityRole="text"
            accessibilityLabel={`${row.label}: ${row.cost} ${c.costUnit(row.cost)}`}
            style={styles.row}
          >
            <Txt role="body" ink="strong" numberOfLines={1} style={styles.label}>
              {row.label}
            </Txt>
            <Txt role="subhead">{row.cost}</Txt>
          </View>
        ))}
      </View>
    </Sheet>
  );
};

const styles = StyleSheet.create({
  rows: { marginTop: grid.x2 },
  row: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: grid.x3,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: tone.hairline,
  },
  label: { minWidth: 0, flex: 1 },
});
