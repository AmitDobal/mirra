import { ChevronRight } from "lucide-react-native";
import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { grid, layout, radii, text, tone } from "@/theme/r5";

type Props = {
  readonly title: string;
  /** One short line under the title. */
  readonly sub?: string;
  /** 48 pt leading slot: thumb, icon tile or Volt. */
  readonly leading?: ReactNode;
  /** Trailing value or control. A chevron shows when the row is tappable and this is empty. */
  readonly trailing?: ReactNode;
  readonly onPress?: () => void;
  /** Second action on the same row (edit / delete menu). Needs `onPress`. */
  readonly onLongPress?: () => void;
  readonly accessibilityLabel?: string;
  readonly accessibilityHint?: string;
};

/**
 * List row (spec r5-revamp §4.4): 64 pt minimum, 48 pt leading slot in one column,
 * title + one sub line, trailing value or chevron. Rows in one list share this height.
 */
export const ListRow = ({ title, sub, leading, trailing, onPress, onLongPress, accessibilityLabel, accessibilityHint }: Props) => {
  const body = (
    <>
      {leading ? <View style={styles.leading}>{leading}</View> : null}
      <View style={styles.copy}>
        <Text numberOfLines={1} style={[text.subhead, { color: tone.text }]}>
          {title}
        </Text>
        {sub ? (
          <Text numberOfLines={1} style={[text.bodySm, { color: tone.textMuted }]}>
            {sub}
          </Text>
        ) : null}
      </View>
      {trailing ?? (onPress ? <ChevronRight size={20} color={tone.textMuted} /> : null)}
    </>
  );
  if (!onPress) return <View style={styles.row}>{body}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? (sub ? `${title}, ${sub}` : title)}
      accessibilityHint={accessibilityHint}
      onPress={onPress}
      onLongPress={onLongPress}
      style={({ pressed }) => [styles.row, pressed ? styles.pressed : null]}
    >
      {body}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  row: {
    minHeight: 64,
    flexDirection: "row",
    alignItems: "center",
    gap: grid.x3,
    borderRadius: radii.tile,
    paddingHorizontal: grid.x4,
    paddingVertical: grid.x2,
    backgroundColor: tone.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: tone.hairline,
  },
  pressed: { backgroundColor: tone.cardRaised },
  leading: { width: layout.control, height: layout.control, alignItems: "center", justifyContent: "center" },
  copy: { minWidth: 0, flex: 1, gap: 2 },
});
