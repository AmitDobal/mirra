import { router, type Href } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { generatingStatusLines } from "@/content/onboarding-flow";
import { onboardingMotionCopy } from "@/content/onboarding-motion";
import { useOnboardingStore } from "@/features/onboarding";
import { GeneratingStatus } from "@/features/onboarding/components/GeneratingStatus";
import { GeneratingWeek } from "@/features/onboarding/components/GeneratingWeek";
import { handoffDelay } from "@/features/onboarding/motion/generating-progress";
import { GENERATING_CHROME, GENERATING_SLOT, fitSlot } from "@/features/onboarding/motion/slot-fit";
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
import { MOTION_CLIPS } from "@/motion/clips.generated";
import { usePlanStore } from "@/stores/plan-store";
import { color, font, radius, space, type } from "@/theme/tokens";
import { MotionClip, useReducedMotion } from "@/ui/motion";

const clip = MOTION_CLIPS["generating-blueprint"];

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

/** S11b — PUT onboarding → generate plan → week-reveal, over the `generating-blueprint` loop. */
const GeneratingScreen = () => {
  const c = onboardingMotionCopy.generating;
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const reducedMotion = useReducedMotion();
  const goal = useOnboardingStore((s) => s.goal) ?? "build_muscle";
  const trainingDays = useOnboardingStore((s) => s.trainingDays);
  const equipment = useOnboardingStore((s) => s.equipment);
  const sessionMinutes = useOnboardingStore((s) => s.sessionMinutes);
  const setWeekPlan = useOnboardingStore((s) => s.setWeekPlan);
  const setPlan = usePlanStore((s) => s.setPlan);
  const started = useRef(false);
  const [ready, setReady] = useState(false);
  const lines = generatingStatusLines[goal];
  const { progress, lineIndex } = useGeneratingProgress(ready, lines.length);
  const slot = Math.min(
    width - space.margin * 2,
    fitSlot(height - insets.top - insets.bottom, GENERATING_CHROME, GENERATING_SLOT),
  );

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
    <View
      style={[
        styles.root,
        { paddingTop: insets.top + space.md + 4, paddingBottom: insets.bottom + space.md },
      ]}
    >
      <Text style={styles.kicker}>{c.kicker}</Text>
      <View style={[styles.slot, { width: slot }]}>
        <MotionClip
          source={clip.source}
          poster={clip.poster}
          aspect={clip.w / clip.h}
          bg="surfaceContainerLow"
          style={styles.clip}
        />
      </View>
      <GeneratingStatus line={lines[lineIndex] ?? lines[0] ?? ""} progress={progress} reducedMotion={reducedMotion} />
      <GeneratingWeek trainingDays={trainingDays} equipment={equipment} sessionMinutes={sessionMinutes} />
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    paddingHorizontal: space.margin,
    backgroundColor: color.surface,
  },
  kicker: {
    textAlign: "center",
    fontFamily: font.labelBold,
    fontSize: type.labelCaps.size,
    lineHeight: type.labelCaps.line,
    letterSpacing: type.labelCaps.tracking * type.labelCaps.size,
    color: color.onSurfaceVariant,
  },
  slot: {
    marginTop: space.lg,
    alignSelf: "center",
  },
  clip: {
    borderRadius: radius.md,
  },
});

export default GeneratingScreen;
