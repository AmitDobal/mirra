import { router, type Href } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { StyleSheet, View, useWindowDimensions } from "react-native";

import { generatingStatus } from "@/content/onboarding-v3/brand";
import { useOnboardingStore } from "@/features/onboarding";
import { GeneratingStatus } from "@/features/onboarding/components/GeneratingStatus";
import { handoffDelay } from "@/features/onboarding/motion/generating-progress";
import { useGeneratingProgress } from "@/features/onboarding/motion/use-generating-progress";
import {
  loadFunnelSnapshot,
  resolveFunnelDestination,
} from "@/features/onboarding/services/funnel-state";
import {
  checkOnboardingSubmit,
  runOnboardingGenerate,
} from "@/features/onboarding/services/run-generate";
import type { OnboardingWeekPlan } from "@/features/onboarding/types";
import type { CurrentPlan } from "@/lib/api";
import { logger } from "@/lib/logger";
import { usePlanStore } from "@/stores/plan-store";
import { layout } from "@/theme/r5";
import { Enter, Screen, Volt } from "@/ui/kit";

/** Volt is the subject: 160 pt, 120 pt on a short phone. */
const voltSize = (height: number): number => (height < 700 ? 120 : 160);

const toCurrentPlan = (plan: OnboardingWeekPlan): CurrentPlan => ({
  id: plan.id,
  version: plan.version,
  status: plan.status,
  weekStart: plan.weekStart,
  summary: plan.summary as CurrentPlan["summary"],
  days: plan.days.map((d) => ({
    id: d.id,
    dayIndex: d.dayIndex,
    date: d.date,
    kind: d.kind,
    label: d.label,
    workout: d.workout ?? null,
  })),
});

/**
 * Generating (r5 spec §8 "Wait"): PUT onboarding → build the no-AI plan preview (AMI-224) →
 * week reveal. Volt thinks (breathing) while the job runs and swaps to `celebrate` the moment
 * the plan is ready; the status line and bar follow the real job phase (AMI-190). The AMI-177
 * guard is unchanged: no quiz this session / already onboarded never submits again.
 */
const GeneratingScreen = () => {
  const { height } = useWindowDimensions();
  const goal = useOnboardingStore((s) => s.goal) ?? "build_muscle";
  const setWeekPlan = useOnboardingStore((s) => s.setWeekPlan);
  const setPlan = usePlanStore((s) => s.setPlan);
  const started = useRef(false);
  const [ready, setReady] = useState(false);
  const lines = generatingStatus[goal];
  const { progress, lineIndex } = useGeneratingProgress(ready);

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    const startedAt = Date.now();
    const answers = useOnboardingStore.getState();

    void (async () => {
      // AMI-177: no quiz this session / onboarded + paid → never PUT or regenerate.
      // Snapshot failure after a walked quiz: submit (API 409s over a completed profile).
      const decision = await checkOnboardingSubmit().catch(() => "submit" as const);
      if (decision === "skip") {
        logger.warn("onboarding.generate_skipped");
        const dest = await resolveFunnelDestination(await loadFunnelSnapshot());
        router.replace(dest as Href);
        return;
      }
      try {
        const plan = await runOnboardingGenerate(answers, { reset: decision === "reset" });
        setWeekPlan(plan);
        setPlan(toCurrentPlan(plan));
      } catch {
        // runOnboardingGenerate already falls back locally; keep UX moving
      } finally {
        // Bar fills to 100 % (step 4), then the hand-off (S11 minimum kept).
        setReady(true);
        const elapsed = Date.now() - startedAt;
        logger.info("onboarding.generate_ready", { ms: elapsed });
        setTimeout(() => {
          router.replace("/(onboarding)/week-reveal");
        }, handoffDelay(elapsed));
      }
    })();
  }, [setPlan, setWeekPlan]);

  return (
    <Screen scroll={false}>
      <View style={styles.body}>
        <Enter index={0}>
          <Volt pose={ready ? "celebrate" : "think"} size={voltSize(height)} />
        </Enter>
        <Enter index={1} style={styles.copy}>
          <GeneratingStatus line={lines[lineIndex]} progress={progress} />
        </Enter>
      </View>
    </Screen>
  );
};

const styles = StyleSheet.create({
  body: { flex: 1, alignItems: "center", justifyContent: "center", gap: layout.section },
  copy: { alignSelf: "stretch" },
});

export default GeneratingScreen;
