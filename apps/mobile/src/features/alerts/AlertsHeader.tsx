import { router } from "expo-router";
import { Check, ChevronLeft } from "lucide-react-native";
import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { ALERTS } from "@/content/alerts";
import { color, font, radius, space, type } from "@/theme/tokens";

import { unreadLabel } from "./alert-model";

type Props = {
  readonly unreadCount: number;
  readonly onMarkAll: () => void;
};

const handleBack = () => {
  if (router.canGoBack()) router.back();
  else router.replace("/(tabs)/today");
};

const CircleButton = ({
  label,
  disabled = false,
  onPress,
  children,
}: {
  readonly label: string;
  readonly disabled?: boolean;
  readonly onPress: () => void;
  readonly children: ReactNode;
}) => (
  <Pressable
    accessibilityRole="button"
    accessibilityLabel={label}
    accessibilityState={{ disabled }}
    disabled={disabled}
    onPress={onPress}
    hitSlop={4}
    style={({ pressed }) => [styles.circle, disabled && styles.disabled, pressed && styles.pressed]}
  >
    {children}
  </Pressable>
);

/** s69 header: back, `Alerts` + lime `n new` chip, mark-all check (disabled at zero unread). */
export const AlertsHeader = ({ unreadCount, onMarkAll }: Props) => (
  <View style={styles.row}>
    <View style={styles.left}>
      <CircleButton label={ALERTS.back} onPress={handleBack}>
        <ChevronLeft size={20} color={color.onSurface} />
      </CircleButton>
      <Text accessibilityRole="header" style={styles.title}>
        {ALERTS.title}
      </Text>
      {unreadCount > 0 ? (
        <View style={styles.chip}>
          <Text style={styles.chipText}>{ALERTS.newChip(unreadLabel(unreadCount))}</Text>
        </View>
      ) : null}
    </View>
    <CircleButton label={ALERTS.markAll} disabled={unreadCount === 0} onPress={onMarkAll}>
      <Check size={20} color={color.onSurface} />
    </CircleButton>
  </View>
);

const styles = StyleSheet.create({
  row: { height: 56, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  left: { flexDirection: "row", alignItems: "center", gap: space.sm + 4 },
  circle: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: color.surfaceContainerHigh,
    backgroundColor: color.surfaceContainerLow,
  },
  disabled: { opacity: 0.4 },
  pressed: { transform: [{ scale: 0.95 }] },
  title: {
    fontFamily: font.headlineSemi,
    fontSize: type.headlineMd.size,
    lineHeight: type.headlineMd.line,
    letterSpacing: -0.3,
    color: color.onSurface,
  },
  chip: { paddingHorizontal: 10, paddingVertical: 2, borderRadius: radius.full, backgroundColor: color.primaryFixed },
  chipText: {
    fontFamily: font.labelBold,
    fontSize: type.labelCaps.size,
    lineHeight: type.labelCaps.line,
    letterSpacing: 0.9,
    textTransform: "uppercase",
    color: color.onPrimaryFixed,
  },
});
