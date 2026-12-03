import { Children, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import { layout } from "@/theme/r5";
import { Enter } from "@/ui/kit";

/**
 * Single-pick answer rows in one column, 12 pt apart (r5 L-6). Rows rise in one after the
 * other behind the question (first six, 50 ms apart), once per mount.
 */
export const AnswerList = ({ children }: { readonly children: ReactNode }) => (
  <View accessibilityRole="radiogroup" style={styles.list}>
    {Children.toArray(children).map((child, i) => (
      // Rows are a fixed list per screen: position is the identity.
      // eslint-disable-next-line react/no-array-index-key
      <Enter key={i} index={i + 2}>
        {child}
      </Enter>
    ))}
  </View>
);

const styles = StyleSheet.create({ list: { gap: layout.gutter } });
