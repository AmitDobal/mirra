import { router, useFocusEffect, useIsFocused } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";

import { goalCopy } from "@/content/goal";
import { onboardingCopy } from "@/content/onboarding";
import { commitButtons } from "@/content/onboarding-v3/commit";
import { grid, layout } from "@/theme/r5";
import { Button, Enter, Screen, Txt, Volt } from "@/ui/kit";
import { useReducedMotion } from "@/ui/motion";

import { sessionsPerWeek } from "../goal-preview";
import { COMMIT, commitPlan, createRunGuard } from "../reveal-motion";
import { syncCommitment } from "../services/commit-sync";
import { handleWeekRevealStart } from "../services/week-reveal-nav";
import { useOnboardingStore } from "../store";
import { buildTimelineV3 } from "../timeline-mode";
import { useGoalPreview } from "../use-goal-preview";
import { BackHeader } from "./BackHeader";
import { HoldToCommit } from "./HoldToCommit";
import { TimelineChartCard, TimelineMilestones, TimelinePathCard } from "./TimelineScreenCards";

const c = goalCopy.onboarding;
const [HOLD_LABEL, NOT_NOW] = commitButtons;
/** Re-arm the commit for Back from auth (the screen stays mounted under the pushed route). */
const REARM_MS = 1000;
const VOLT = 72;

type Props = {
  /** Dev preview override; defaults to the OS setting. */
  readonly reducedMotion?: boolean;
};

/**
 * "Your path" (r5 spec §7.3; AMI-191): Volt beside the one-line verdict, the goal's layout
 * (chart draw-on, recomp band, or milestones only), the ≤7-word commit line, hold to commit.
 * Commit saves first, then Volt celebrates for one beat (`COMMIT.celebrateMs`, 600 ms static
 * under reduced motion) before auth / paywall.
 */
export const TimelineScreen = ({ reducedMotion }: Props = {}) => {
  const osReduced = useReducedMotion();
  const reduced = reducedMotion ?? osReduced;
  const focused = useIsFocused();
  const { source, projection } = useGoalPreview();
  const sessionMinutes = useOnboardingStore((s) => s.sessionMinutes);
  const summary = useOnboardingStore((s) => s.weekPlan?.summary);
  const setCommitment = useOnboardingStore((s) => s.setCommitment);
  const guard = useRef(createRunGuard()).current;
  const beat = useRef<ReturnType<typeof setTimeout> | null>(null);
  const leaving = useRef(false);
  const [celebrate, setCelebrate] = useState<number | null>(null);

  const t = useMemo(() => {
    const goalLabel = onboardingCopy.goal.options.find((o) => o.id === source.goal)?.label ?? "";
    const experienceLabel = onboardingCopy.experience.options.find((o) => o.id === source.experience)?.label ?? "";
    return buildTimelineV3(source.goal, projection, {
      unit: source.weightUnit,
      goalLabel,
      paceLabel: onboardingCopy.target[source.pace],
      experienceLabel,
      sessions: sessionsPerWeek(source.trainingDays),
      sessionMinutes,
      kcal: summary?.kcalTarget ?? null,
      proteinG: summary?.proteinG ?? null,
    });
  }, [projection, source, sessionMinutes, summary]);

  const clearBeat = () => {
    if (beat.current) clearTimeout(beat.current);
    beat.current = null;
  };

  // Leaving mid-beat (Back, app switch) cancels the run; the commitment is already saved.
  useFocusEffect(
    useCallback(
      () => () => {
        guard.cancel();
        clearBeat();
        setCelebrate(null);
      },
      [guard],
    ),
  );
  useEffect(() => () => clearBeat(), []);

  const persist = (committed: boolean) => {
    setCommitment(committed ? { committedAt: Date.now() } : null);
    void syncCommitment();
  };

  const finishRun = (token: number) => {
    if (!guard.isCurrent(token)) return;
    guard.cancel();
    clearBeat();
    handleWeekRevealStart();
    setTimeout(() => setCelebrate(null), REARM_MS);
  };

  const commit = () => {
    if (celebrate !== null) return;
    // Persist before the beat: leaving mid-celebration still keeps the commitment (AMI-180/182).
    persist(true);
    const token = guard.next();
    setCelebrate(token);
    beat.current = setTimeout(() => finishRun(token), commitPlan(reduced, COMMIT.celebrateMs).waitMs);
  };

  const notNow = () => {
    if (leaving.current || celebrate !== null) return;
    leaving.current = true;
    setTimeout(() => {
      leaving.current = false;
    }, REARM_MS);
    persist(false);
    handleWeekRevealStart();
  };

  const footer = (
    <>
      <HoldToCommit
        label={HOLD_LABEL}
        accessibilityLabel={c.holdA11y}
        accessibilityHint={c.holdA11yHint}
        disabled={celebrate !== null}
        onCommit={commit}
      />
      <Button label={NOT_NOW} variant="ghost" size="md" onPress={notNow} />
    </>
  );

  return (
    <Screen header={<BackHeader label={c.backLabel} onBack={() => router.back()} />} footer={footer}>
      <Enter index={0} style={styles.lead}>
        <Volt pose={celebrate === null ? "idle" : "celebrate"} size={VOLT} paused={!focused} />
        <Txt role="heading" header style={styles.title}>
          {t.bubble}
        </Txt>
      </Enter>
      <Enter index={1} style={styles.body}>
        {t.layout === "chart" ? <TimelinePathCard t={t} reducedMotion={reduced} /> : null}
        {t.layout === "band" ? <TimelineChartCard view={t.view} reducedMotion={reduced} /> : null}
        {t.layout === "milestones" ? <TimelineMilestones rows={t.rows} reducedMotion={reduced} /> : null}
      </Enter>
      <View style={styles.commit}>
        <Txt role="subhead" center>
          {t.commitLine}
        </Txt>
      </View>
    </Screen>
  );
};

const styles = StyleSheet.create({
  lead: { flexDirection: "row", alignItems: "center", gap: grid.x4 },
  title: { flex: 1 },
  body: { marginTop: layout.section },
  // The promise sits in the free space just above the hold button, where the thumb is.
  commit: { flexGrow: 1, justifyContent: "flex-end", paddingTop: layout.section },
});
