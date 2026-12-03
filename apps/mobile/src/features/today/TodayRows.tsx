import { router } from "expo-router";
import { Camera, HeartPulse } from "lucide-react-native";
import { memo } from "react";
import { StyleSheet, View } from "react-native";

import { radii, tone } from "@/theme/r5";
import { ListRow, Tag } from "@/ui/kit";

import { FlameIcon } from "./FlameIcon";
import type { StreakRow as StreakModel } from "./today-model";

const IconTile = ({ children }: { children: React.ReactNode }) => <View style={styles.tile}>{children}</View>;

/** Streak and rank in one row (audit T-03). Opens the rank screen. */
export const StreakRow = memo(({ row }: { row: StreakModel }) => (
  <ListRow
    title={row.title}
    sub={row.sub}
    leading={
      <IconTile>
        <FlameIcon size={24} lit={row.lit} />
      </IconTile>
    }
    accessibilityLabel={`${row.title}. ${row.sub}. Open rank`}
    onPress={() => router.push("/kinetic-rank")}
  />
));
StreakRow.displayName = "StreakRow";

/** Daily check-in, shown only while it is due. */
export const CheckInRow = memo(({ onPress }: { onPress: () => void }) => (
  <ListRow
    title="How are you today?"
    sub="Tell the coach. Takes 10 seconds"
    leading={
      <IconTile>
        <HeartPulse size={22} color={tone.accent2} />
      </IconTile>
    }
    trailing={<Tag tone="lilac" label="Due" />}
    accessibilityLabel="Check-in due. Open check-in"
    onPress={onPress}
  />
));
CheckInRow.displayName = "CheckInRow";

const isSunday = (iso: string): boolean => new Date(`${iso}T12:00:00`).getDay() === 0;

/** Weekly photo: only on the day it is due, so it is never a dead `Soon` row. */
export const WeeklyPhotoRow = memo(({ todayDate }: { todayDate: string }) =>
  isSunday(todayDate) ? (
    <ListRow
      title="Weekly photo"
      sub="See how your shape changed"
      leading={
        <IconTile>
          <Camera size={22} color={tone.accent2} />
        </IconTile>
      }
      accessibilityLabel="Weekly shape check-in"
      onPress={() => router.push("/(tabs)/progress")}
    />
  ) : null,
);
WeeklyPhotoRow.displayName = "WeeklyPhotoRow";

const styles = StyleSheet.create({
  tile: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.thumb,
    backgroundColor: tone.cardRaised,
  },
});
