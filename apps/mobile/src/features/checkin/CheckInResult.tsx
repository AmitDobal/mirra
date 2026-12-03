import { useIsFocused } from "expo-router";
import { CalendarDays } from "lucide-react-native";
import { StyleSheet, View } from "react-native";

import { CHECKIN_RESULT } from "@/content/checkin";
import { openRebuild } from "@/features/coach/open-rebuild";
import { useTodayStore } from "@/features/today/today-store";
import { grid, layout, radii, tone } from "@/theme/r5";
import { Button, Enter, ListRow, Screen, ScreenHeader, StatTile, Txt, Volt } from "@/ui/kit";

import { SHORT_MINUTES } from "./checkin-logic";
import { useCheckInStore } from "./checkin-store";
import { ChangeCard, ModePills } from "./ResultParts";
import { fatigueBarPct, resultLine, resultLineId, resultPose, signedPct } from "./result-model";

type Props = {
  /** Leave the flow (Today). Looks good, Keep original and the X all end here. */
  readonly onDone: () => void;
};

const openWeek = () => openRebuild("/(tabs)/rebuild");

/**
 * Check-in result (r5, spec §8): one job, what changed? Volt and the verdict, the plan on
 * the lime card, three picks, two numbers. Everything is in the screen column, so Volt can
 * never be cut by the edge (audit C-01). `Looks good` is the one action in the sticky zone.
 */
export const CheckInResult = ({ onDone }: Props) => {
  const focused = useIsFocused();
  const result = useCheckInStore((s) => s.result);
  const chooseMode = useCheckInStore((s) => s.chooseMode);
  const keepOriginal = useCheckInStore((s) => s.keepOriginal);
  const planned = useTodayStore((s) => s.workout?.durationMin ?? null);

  if (!result) return null;
  const { mode, diff } = result;
  const verdict = resultLineId(mode, diff);
  const shortMin = planned != null ? Math.min(SHORT_MINUTES, planned) : SHORT_MINUTES;
  const changed = diff != null && diff.afterMin !== diff.beforeMin;

  const handleKeepOriginal = () => {
    keepOriginal();
    onDone();
  };

  return (
    <Screen
      header={<ScreenHeader variant="modal" onBack={onDone} />}
      footer={
        <>
          <Button label={CHECKIN_RESULT.done} onPress={onDone} />
          {changed ? (
            <Button variant="ghost" size="md" label={CHECKIN_RESULT.keepOriginal} onPress={handleKeepOriginal} />
          ) : null}
        </>
      }
    >
      <View style={styles.body}>
        <Enter index={0} style={styles.verdict}>
          <Volt pose={resultPose(verdict)} size={72} paused={!focused} />
          <Txt role="display" header numberOfLines={2} fit style={styles.flex}>
            {resultLine(mode, diff)}
          </Txt>
        </Enter>
        {diff ? (
          <>
            <Enter index={1}>
              <ChangeCard diff={diff} lighter={verdict === "lighter" || verdict === "short"} />
            </Enter>
            <Enter index={2}>
              <ModePills mode={mode} shortMin={shortMin} onChange={chooseMode} />
            </Enter>
            <Enter index={3} style={styles.tiles}>
              <StatTile label={CHECKIN_RESULT.volume} value={`${Math.round(diff.volumeMatchPct)}%`} progress={diff.volumeMatchPct / 100} />
              <StatTile
                tone="surface"
                label={CHECKIN_RESULT.fatigue}
                value={signedPct(diff.fatiguePct)}
                progress={fatigueBarPct(diff.fatiguePct) / 100}
              />
            </Enter>
          </>
        ) : null}
        <Enter index={4}>
          {/* Week preview → rebuild preview; free users get the Pro sheet, never free AI (AMI-224). */}
          <ListRow
            title={CHECKIN_RESULT.week}
            leading={
              <View style={styles.icon}>
                <CalendarDays size={22} color={tone.accent2} />
              </View>
            }
            onPress={openWeek}
          />
        </Enter>
      </View>
    </Screen>
  );
};

const styles = StyleSheet.create({
  flex: { minWidth: 0, flex: 1 },
  body: { gap: layout.gutter },
  verdict: { flexDirection: "row", alignItems: "center", gap: grid.x3, marginBottom: grid.x2 },
  tiles: { flexDirection: "row", gap: layout.gutter },
  icon: {
    width: layout.tapMin,
    height: layout.tapMin,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.thumb,
    backgroundColor: tone.cardRaised,
  },
});
