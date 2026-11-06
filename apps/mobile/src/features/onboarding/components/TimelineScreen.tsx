import { router, useFocusEffect } from "expo-router";
import { ChevronLeft } from "lucide-react-native";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { goalCopy } from "@/content/goal";
import { onboardingCopy } from "@/content/onboarding";
import { commitButtons } from "@/content/onboarding-v3/commit";
import { VoltBubble, volt } from "@/features/volt";
import { MOTION_CLIPS } from "@/motion/clips.generated";
import { color, font, radius, space, type } from "@/theme/tokens";
import { Button } from "@/ui";
import { useReducedMotion } from "@/ui/motion";

import { sessionsPerWeek } from "../goal-preview";
import { commitPlan, createRunGuard } from "../reveal-motion";
import { syncCommitment } from "../services/commit-sync";
import { handleWeekRevealStart } from "../services/week-reveal-nav";
import { useOnboardingStore } from "../store";
import { buildTimelineV3 } from "../timeline-mode";
import { useGoalPreview } from "../use-goal-preview";
import { HoldToCommit } from "./HoldToCommit";
import { OnboardingShell } from "./OnboardingShell";
import { TimelineChartCard, TimelineMilestones, TimelinePathCard } from "./TimelineScreenCards";
import { VoltSpot } from "./VoltSpot";

const c = goalCopy.onboarding;
const [HOLD_LABEL, NOT_NOW] = commitButtons;
const CELEBRATE_MS = MOTION_CLIPS["volt-celebrate"].durationMs;
/** Re-arm the commit for Back from auth (the screen stays mounted under the pushed route). */
const REARM_MS = 1000;

type Props = {
  /** Dev preview override; defaults to the OS setting. */
  readonly reducedMotion?: boolean;
};

/**
 * S43c / S43b "Your path" with Volt (AMI-191, arch onboarding-v3-volt §6): Volt in the quiz
 * spot + per-mode bubble, the goal's layout (chart draw-on, recomp band, or milestones only),
 * the ≤7-word commit line, hold to commit. Commit saves first, then Volt plays
 * `volt-celebrate` once and hands back to the live idle Volt before auth / paywall.
 */
export const TimelineScreen = ({ reducedMotion }: Props = {}) => {
  const osReduced = useReducedMotion();
  const reduced = reducedMotion ?? osReduced;
  const { source, projection } = useGoalPreview();
  const sessionMinutes = useOnboardingStore((s) => s.sessionMinutes);
  const summary = useOnboardingStore((s) => s.weekPlan?.summary);
  const setCommitment = useOnboardingStore((s) => s.setCommitment);
  const guard = useRef(createRunGuard()).current;
  const failsafe = useRef<ReturnType<typeof setTimeout> | null>(null);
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

  const clearFailsafe = () => {
    if (failsafe.current) clearTimeout(failsafe.current);
    failsafe.current = null;
  };

  // The layout's persistent Volt (AMI-195) stays hidden here: this screen draws its own in-row
  // Volt so the celebrate clip can cover it rect-for-rect.
  useFocusEffect(
    useCallback(() => {
      volt.setSlot("hidden");
      return () => {
        guard.cancel();
        clearFailsafe();
        setCelebrate(null);
      };
    }, [guard]),
  );
  useEffect(() => () => clearFailsafe(), []);

  const persist = (committed: boolean) => {
    setCommitment(committed ? { committedAt: Date.now() } : null);
    void syncCommitment();
  };

  const finishRun = (token: number) => {
    if (!guard.isCurrent(token)) return;
    guard.cancel();
    clearFailsafe();
    handleWeekRevealStart();
    setTimeout(() => setCelebrate(null), REARM_MS);
  };

  const commit = () => {
    if (celebrate !== null) return;
    // Persist before the beat: leaving mid-clip still keeps the commitment (AMI-180/182).
    persist(true);
    const token = guard.next();
    setCelebrate(token);
    failsafe.current = setTimeout(() => finishRun(token), commitPlan(reduced, CELEBRATE_MS).failsafeMs);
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

  const header = (
    <View style={styles.top}>
      <Pressable accessibilityRole="button" accessibilityLabel={c.backLabel} onPress={() => router.back()} style={styles.back}>
        <ChevronLeft size={20} color={color.onSurface} />
      </Pressable>
    </View>
  );

  const footer = (
    <>
      <HoldToCommit
        label={HOLD_LABEL}
        accessibilityLabel={c.holdA11y}
        accessibilityHint={c.holdA11yHint}
        disabled={celebrate !== null}
        onCommit={commit}
      />
      <Button label={NOT_NOW} variant="ghost" onPress={notNow} />
    </>
  );

  return (
    <OnboardingShell header={header} footer={footer}>
      <View style={styles.voltRow}>
        <VoltSpot
          state="idle"
          goal={source.goal}
          celebrate={celebrate}
          onCelebrateEnd={finishRun}
          reducedMotion={reduced}
        />
        <VoltBubble text={t.bubble} inset={false} style={styles.bubble} />
      </View>

      {t.layout === "chart" ? <TimelinePathCard t={t} reducedMotion={reduced} /> : null}
      {t.layout === "band" ? <TimelineChartCard view={t.view} reducedMotion={reduced} /> : null}
      {t.layout === "milestones" ? <TimelineMilestones rows={t.rows} reducedMotion={reduced} /> : null}

      <Text style={styles.commitLine}>{t.commitLine}</Text>
    </OnboardingShell>
  );
};

const styles = StyleSheet.create({
  top: { height: 48, flexDirection: "row", alignItems: "center" },
  back: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    backgroundColor: color.surfaceContainerHigh,
    alignItems: "center",
    justifyContent: "center",
  },
  voltRow: { marginTop: space.lg, flexDirection: "row", alignItems: "flex-start" },
  bubble: { marginLeft: 12, marginRight: 0, flexShrink: 1 },
  commitLine: {
    marginTop: space.lg,
    textAlign: "center",
    fontFamily: font.bodyMedium,
    fontSize: type.bodyLg.size,
    lineHeight: type.bodyLg.line,
    color: color.onSurface,
  },
});
