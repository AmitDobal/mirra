import { router } from "expo-router";
import { Bell, User, type LucideIcon } from "lucide-react-native";
import { memo } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { unreadLabel } from "@/features/alerts/alert-meta";
import { grid, layout, radii, text, tone } from "@/theme/r5";
import { ScreenHeader } from "@/ui/kit";

type Props = {
  readonly onBell: () => void;
  /** Unread in-app alerts; shows a lime count badge on the bell. */
  readonly unreadCount?: number;
};

const RoundBtn = ({ label, Icon, onPress, badge }: { label: string; Icon: LucideIcon; onPress: () => void; badge?: string }) => (
  <Pressable
    accessibilityRole="button"
    accessibilityLabel={label}
    onPress={onPress}
    style={({ pressed }) => [styles.round, pressed ? styles.pressed : null]}
  >
    <Icon size={20} color={tone.text} />
    {badge ? (
      <View pointerEvents="none" style={styles.badge}>
        <Text style={[text.caption, styles.badgeText]}>{badge}</Text>
      </View>
    ) : null}
  </Pressable>
);

/**
 * Today header (spec r5-revamp L-3, audit T-03): title, bell, profile. Streak and rank
 * moved into one row of the body; the check-in pill became a row too.
 */
export const TodayHeader = memo(({ onBell, unreadCount = 0 }: Props) => (
  <ScreenHeader
    variant="root"
    title="Today"
    trailing={
      <View style={styles.trailing}>
        <RoundBtn
          label={unreadCount > 0 ? `Notifications, ${unreadCount} unread` : "Notifications"}
          Icon={Bell}
          onPress={onBell}
          badge={unreadCount > 0 ? unreadLabel(unreadCount) : undefined}
        />
        <RoundBtn label="Open profile" Icon={User} onPress={() => router.push("/(tabs)/you")} />
      </View>
    }
  />
));
TodayHeader.displayName = "TodayHeader";

const styles = StyleSheet.create({
  trailing: { flexDirection: "row", gap: grid.x2 },
  round: {
    width: layout.tapMin,
    height: layout.tapMin,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.pill,
    backgroundColor: tone.cardRaised,
  },
  pressed: { opacity: 0.7 },
  // A badge on its own icon is the one allowed absolute element (rule L-1).
  badge: {
    position: "absolute",
    top: -2,
    right: -2,
    minWidth: 20,
    height: 20,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.pill,
    paddingHorizontal: grid.x1,
    backgroundColor: tone.accent,
  },
  badgeText: { color: tone.onAccent, fontFamily: text.label.fontFamily },
});
