import { ChevronLeft, X } from "lucide-react-native";
import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { color, font } from "@/theme/tokens";

type Props = {
  readonly title: string;
  /** s65 back chevron or s66 close cross. */
  readonly icon: "back" | "close";
  readonly onPress: () => void;
  readonly accessibilityLabel: string;
  /** Right slot (s65 quota chip); keeps the title centred when empty. */
  readonly right?: ReactNode;
};

/** s65 / s66 top bar: 40 pt round hairline button, centred title, balance slot. */
export const CoachTopBar = ({ title, icon, onPress, accessibilityLabel, right }: Props) => {
  const Icon = icon === "back" ? ChevronLeft : X;
  return (
    <View style={styles.bar}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        onPress={onPress}
        hitSlop={4}
        style={({ pressed }) => [styles.button, pressed && styles.pressed]}
      >
        <Icon size={20} color={color.onSurface} strokeWidth={2.2} />
      </Pressable>
      <View pointerEvents="none" style={styles.center}>
        <Text style={styles.title} accessibilityRole="header" numberOfLines={1}>
          {title}
        </Text>
      </View>
      <View style={styles.side}>{right}</View>
    </View>
  );
};

const styles = StyleSheet.create({
  bar: {
    height: 56,
    paddingHorizontal: 20,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  button: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: color.surfaceContainerLow,
    borderWidth: 1,
    borderColor: color.surfaceContainerHigh,
  },
  pressed: { transform: [{ scale: 0.95 }] },
  center: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, alignItems: "center", justifyContent: "center", paddingHorizontal: 96 },
  title: { fontFamily: font.headlineSemi, fontSize: 16, lineHeight: 20, color: color.onSurface },
  side: { minWidth: 40, alignItems: "flex-end" },
});
