import { StyleSheet, View } from "react-native";

import { haptics } from "@/lib/haptics";
import { space } from "@/theme/tokens";
import { Chip } from "@/ui";

type Props<Id extends string> = {
  readonly items: readonly { readonly id: Id; readonly label: string }[];
  readonly isSelected: (id: Id) => boolean;
  readonly onToggle: (id: Id) => void;
};

/** Multi-pick chip wrap (lifestyle, avoid, focus): `select()` haptic, check glyph when on. */
export const ChipGroup = <Id extends string>({ items, isSelected, onToggle }: Props<Id>) => (
  <View style={styles.wrap}>
    {items.map((item) => (
      <Chip
        key={item.id}
        label={item.label}
        selected={isSelected(item.id)}
        showCheck
        onPress={() => {
          haptics.select();
          onToggle(item.id);
        }}
      />
    ))}
  </View>
);

const styles = StyleSheet.create({
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: space.sm },
});
