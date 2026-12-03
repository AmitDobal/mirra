import { useIsFocused } from "expo-router";
import { memo, useEffect, useRef, useState } from "react";
import { StyleSheet, View, useWindowDimensions } from "react-native";

import { LIVE } from "@/content/workout-copy";
import { haptics } from "@/lib/haptics";
import { grid, tone } from "@/theme/r5";
import { Txt, Volt } from "@/ui/kit";

import { CHEER_MS, livePose, ringSize } from "./live-model";
import { RestRing } from "./RestRing";
import { useRestTimer } from "./use-rest-timer";
import { useWorkoutStore } from "./workout-store";

type Props = {
  /** Rest prescription of the current exercise, in seconds. */
  readonly restSec: number;
  /** Set number that is due (or being corrected). */
  readonly setNumber: number;
  readonly targetReps?: string | null;
};

/**
 * Volt and the one thing to do now (spec r5-revamp §7.3 Live workout). A set is due: Volt
 * pushes and the set number shows. A set was logged: Volt cheers once, then rests beside
 * the countdown ring. The ring is only on screen while a rest runs (audit W-01).
 * Owns the 250 ms rest tick, so the rest of the HUD does not re-render while it counts.
 */
export const LiveCoach = memo(({ restSec, setNumber, targetReps }: Props) => {
  const rest = useRestTimer(restSec);
  const paused = useWorkoutStore((s) => s.paused);
  const logged = useWorkoutStore((s) => s.logged);
  const focused = useIsFocused();
  const { height } = useWindowDimensions();
  const [cheering, setCheering] = useState(false);
  const first = useRef(true);

  // Set logged: one short cheer (Volt hops on arrive), then the pose follows the timer.
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    setCheering(true);
    const id = setTimeout(() => setCheering(false), CHEER_MS);
    return () => clearTimeout(id);
  }, [logged]);

  // Rest over: one success tap, so the user can keep the phone on the floor.
  const wasResting = useRef(rest.resting);
  useEffect(() => {
    if (wasResting.current && !rest.resting && rest.word === "GO") haptics.success();
    wasResting.current = rest.resting;
  }, [rest.resting, rest.word]);

  const pose = livePose({ cheering, paused, resting: rest.resting });
  return (
    <View style={styles.row}>
      <Volt pose={pose} size={72} paused={!focused} />
      {rest.resting ? (
        <RestRing
          left={rest.left}
          pct={rest.pct}
          word={rest.word}
          resting={rest.resting}
          onSkip={rest.skip}
          size={ringSize(height)}
        />
      ) : (
        <View
          accessible
          accessibilityLabel={`Set ${setNumber}${targetReps ? `, ${LIVE.repRange(targetReps)}` : ""}`}
          style={styles.copy}
        >
          <Txt role="metricLg" ink="strong" numberOfLines={1} fit>
            {LIVE.setN(setNumber)}
          </Txt>
          {targetReps ? (
            <Txt role="subhead" color={tone.accent} numberOfLines={1}>
              {LIVE.repRange(targetReps)}
            </Txt>
          ) : null}
        </View>
      )}
    </View>
  );
});
LiveCoach.displayName = "LiveCoach";

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: grid.x5 },
  copy: { minWidth: 0, flexShrink: 1, gap: grid.x1 },
});
