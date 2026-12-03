import { Info } from "lucide-react-native";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { grid, tone } from "@/theme/r5";
import { Button, ListRow, Sheet, Txt } from "@/ui/kit";

import { microRows, warningChip } from "./result-model";
import type { Micros } from "./snap-model";

type Props = { readonly warnings: readonly string[]; readonly micros: Micros };

/** One button (`High sodium`…) that opens a sheet with the warnings and fiber / sugar / sodium. */
export const WarningChip = ({ warnings, micros }: Props) => {
  const [open, setOpen] = useState(false);
  const label = warningChip(warnings, micros);
  if (!label) return null;
  const rows = microRows(micros);
  return (
    <View style={styles.row}>
      <Button
        variant="secondary"
        size="md"
        inline
        label={label}
        icon={<Info size={16} color={tone.accent2} />}
        iconLeading
        onPress={() => setOpen(true)}
      />
      <Sheet visible={open} title={label} onClose={() => setOpen(false)}>
        {warnings.slice(0, 3).map((w) => (
          <Txt key={w} role="body">
            {w}
          </Txt>
        ))}
        {rows.map((r) => (
          <ListRow
            key={r.label}
            title={r.label}
            trailing={
              <Txt role="subhead" ink={r.flag ? "danger" : "strong"}>
                {r.value}
              </Txt>
            }
          />
        ))}
      </Sheet>
    </View>
  );
};

const styles = StyleSheet.create({ row: { flexDirection: "row", gap: grid.x2 } });
