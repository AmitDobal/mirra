import { Info } from "lucide-react-native";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { haptics } from "@/lib/haptics";
import { color, font, radius, type } from "@/theme/tokens";

type Props = {
  readonly text: string;
  /** Optional line behind an info button (PM: cycle "Nothing's tracked."). */
  readonly info?: string;
};

/**
 * Volt's speech bubble (Stitch s03c): surface-high pill, 20 pt radius, tail pointing left at
 * eye level. The question is the screen's first `header` so screen readers read it first.
 */
export const QuizBubble = ({ text, info }: Props) => {
  const [open, setOpen] = useState(false);
  return (
    <View style={styles.wrap}>
      <View style={styles.tail} />
      <View style={styles.bubble}>
        <View style={styles.row}>
          <Text accessibilityRole="header" style={styles.text}>
            {text}
          </Text>
          {info ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="More info"
              accessibilityState={{ expanded: open }}
              hitSlop={10}
              onPress={() => {
                haptics.select();
                setOpen((v) => !v);
              }}
              style={styles.info}
            >
              <Info size={18} color={open ? color.primaryFixed : color.onSurfaceVariant} />
            </Pressable>
          ) : null}
        </View>
        {info && open ? (
          <Text accessibilityLiveRegion="polite" style={styles.infoText}>
            {info}
          </Text>
        ) : null}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: { flex: 1, marginLeft: 12 },
  tail: {
    position: "absolute",
    left: -7,
    top: 18,
    width: 0,
    height: 0,
    borderTopWidth: 6,
    borderBottomWidth: 6,
    borderRightWidth: 8,
    borderTopColor: "transparent",
    borderBottomColor: "transparent",
    borderRightColor: color.surfaceContainerHigh,
  },
  bubble: {
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: color.surfaceContainerHigh,
  },
  row: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
  text: {
    flex: 1,
    fontFamily: font.headlineSemi,
    fontSize: type.headlineSm.size,
    lineHeight: type.headlineSm.line,
    color: color.onSurface,
  },
  info: {
    width: 24,
    height: 24,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
  },
  infoText: {
    marginTop: 6,
    fontFamily: font.body,
    fontSize: type.bodyMd.size,
    lineHeight: type.bodyMd.line,
    color: color.onSurfaceVariant,
  },
});
