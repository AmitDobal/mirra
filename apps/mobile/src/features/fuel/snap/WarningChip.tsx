import { Info } from "lucide-react-native";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";

import { sx } from "@/theme/sx";
import { color } from "@/theme/tokens";

import { microRows, warningChip } from "./result-model";
import { SheetFrame } from "./SheetFrame";
import type { Micros } from "./snap-model";

type Props = { readonly warnings: readonly string[]; readonly micros: Micros };

/** s53 single lilac chip (`High sodium`…); the sheet holds the AI warnings + fiber / sugar / sodium. */
export const WarningChip = ({ warnings, micros }: Props) => {
  const [open, setOpen] = useState(false);
  const label = warningChip(warnings, micros);
  if (!label) return null;
  const rows = microRows(micros);
  return (
    <View style={sx("mx-5 mt-3 flex-row")}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={() => setOpen(true)}
        hitSlop={6}
        style={sx("flex-row items-center gap-1.5 rounded-full bg-secondary-container px-[14px] py-1.5")}
      >
        <Info size={16} color={color.secondary} />
        <Text style={sx("font-label-md text-label-md text-secondary")}>{label}</Text>
      </Pressable>
      <SheetFrame visible={open} title={label} onClose={() => setOpen(false)}>
        {warnings.slice(0, 3).map((w) => (
          <Text key={w} style={sx("mt-3 font-body-md text-body-md text-on-surface")}>
            {w}
          </Text>
        ))}
        {rows.length > 0 ? (
          <View style={sx("mt-4 flex-row flex-wrap gap-space-sm")}>
            {rows.map((r) => (
              <View
                key={r.label}
                style={sx("flex-row items-center gap-1.5 rounded-full bg-surface-container-high px-3 py-1.5")}
              >
                <Text style={sx("font-label-md text-label-md text-on-surface-variant")}>{r.label}</Text>
                <Text style={sx(`font-label-md text-label-md ${r.flag ? "text-error" : "text-on-surface"}`)}>
                  {r.value}
                </Text>
              </View>
            ))}
          </View>
        ) : null}
      </SheetFrame>
    </View>
  );
};
