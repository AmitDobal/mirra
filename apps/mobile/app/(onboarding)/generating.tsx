import { router, type Href } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { StyleSheet, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { generatingStatus } from "@/content/onboarding-v3/brand";
import { useOnboardingStore } from "@/features/onboarding";
import { ClipFeather } from "@/features/onboarding/components/ClipFeather";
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
import { useVoltScene } from "@/features/volt";
import type { CurrentPlan } from "@/lib/api";
import { logger } from "@/lib/logger";
import { MOTION_CLIPS } from "@/motion/clips.generated";
import { usePlanStore } from "@/stores/plan-store";
import { color, space } from "@/theme/tokens";
import { MotionClip, useReducedMotion } from "@/ui/motion";

const clip = MOTION_CLIPS["volt-think"];
/** Stitch s11c: 300 pt slot, 120 pt below the status bar. */
const SLOT = 300;
const SLOT_TOP = 120;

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
 * S11c — PUT onboarding → generate plan → week-reveal over the `volt-think` loop (Volt is in
 * the clip, host hidden). Status line + pill follow the real job (AMI-190); AMI-177 guard kept.
 */
const GeneratingScreen = () => {
  useVoltScene({ slot: "hidden" });
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const reducedMotion = useReducedMotion();
  const goal = useOnboardingStore((s) => s.goal) ?? "build_muscle";
  const setWeekPlan = useOnboardingStore((s) => s.setWeekPlan);
  const setPlan = usePlanStore((s) => s.setPlan);
  const started = useRef(false);
  const [ready, setReady] = useState(false);
  const lines = generatingStatus[goal];
  const { progress, lineIndex } = useGeneratingProgress(ready);
  const slot = Math.min(SLOT, width - space.margin * 2);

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
    <View style={[styles.root, { paddingTop: insets.top + SLOT_TOP, paddingBottom: insets.bottom }]}>
      <View style={{ width: slot, height: slot }}>
        <MotionClip source={clip.source} poster={clip.poster} aspect={clip.w / clip.h} bg="surface" />
        <ClipFeather width={slot} height={slot} />
      </View>
      <GeneratingStatus line={lines[lineIndex]} progress={progress} reducedMotion={reducedMotion} />
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: "center",
    paddingHorizontal: space.margin,
    backgroundColor: color.surface,
  },
});

export default GeneratingScreen;
