import { router, useFocusEffect, useIsFocused } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";

import { brandCopy } from "@/content/onboarding-v3/brand";
import { useOnboardingStore } from "@/features/onboarding";
import { BackHeader } from "@/features/onboarding/components/BackHeader";
import { WeekRevealDays } from "@/features/onboarding/components/WeekRevealDays";
import { WeekRevealFooter } from "@/features/onboarding/components/WeekRevealFooter";
import { WeekRevealPlan } from "@/features/onboarding/components/WeekRevealPlan";
import { WEEK_REVEAL, weekRevealPlan } from "@/features/onboarding/reveal-motion";
import { loadWeekPlanFromDb } from "@/features/onboarding/services/plan-persist";
import { fromApiPlan } from "@/features/onboarding/services/week-reveal-map";
import type { OnboardingWeekPlan } from "@/features/onboarding/types";
import { buildWeekRevealView } from "@/features/onboarding/week-reveal-view";
import { getCurrentPlan } from "@/lib/api";
import { success } from "@/lib/haptics";
import { usePlanStore } from "@/stores/plan-store";
import { grid, layout } from "@/theme/r5";
import { Enter, Screen, Txt, Volt } from "@/ui/kit";
import { useReducedMotion } from "@/ui/motion";

const VOLT = 72;

/**
 * Week reveal (r5 spec §7.3): Volt celebrates with one hop beside "Your week is ready.", the
 * day pills fill in 40 ms apart, then the lime first-workout card and two workout rows rise in.
 * One `success()` haptic on arrival. Reduced motion: static, haptic kept.
 */
const WeekRevealScreen = () => {
  const reduced = useReducedMotion();
  const focused = useIsFocused();
  const trainingDays = useOnboardingStore((s) => s.trainingDays);
  const storePlan = useOnboardingStore((s) => s.weekPlan);
  const planStore = usePlanStore((s) => s.plan);
  const setPlan = usePlanStore((s) => s.setPlan);
  const [extra, setExtra] = useState<OnboardingWeekPlan | null>(null);
  const [hop, setHop] = useState(0);
  const arrived = useRef(false);

  useEffect(() => {
    let alive = true;
    void (async () => {
      try {
        const api = await getCurrentPlan();
        if (!alive || !api?.days?.length) throw new Error("empty");
        setPlan(api);
        setExtra(fromApiPlan(api));
        return;
      } catch {
        /* fall through */
      }
      const db = await loadWeekPlanFromDb();
      if (alive) setExtra(db);
    })();
    return () => {
      alive = false;
    };
  }, [setPlan]);

  // Volt hops on every arrival (also Back from the timeline); the haptic fires once.
  useFocusEffect(
    useCallback(() => {
      setHop((n) => n + 1);
      if (!arrived.current) {
        arrived.current = true;
        success();
      }
    }, []),
  );

  const plan = storePlan ?? (planStore ? fromApiPlan(planStore) : null) ?? extra;
  const view = useMemo(() => buildWeekRevealView(plan, trainingDays), [plan, trainingDays]);
  // Freeze the stagger to the first paint so a late plan load does not replay it.
  const motion = useMemo(() => weekRevealPlan(reduced), [reduced]);

  return (
    <Screen
      header={<BackHeader onBack={router.canGoBack() ? () => router.back() : undefined} />}
      footer={<WeekRevealFooter />}
    >
      <Enter index={0} style={styles.lead}>
        <Volt pose="celebrate" size={VOLT} bump={hop} paused={!focused} />
        <Txt role="title" header style={styles.title}>
          {brandCopy.weekReveal.bubble}
        </Txt>
      </Enter>
      <View style={styles.plan}>
        <WeekRevealDays days={view.days} delays={motion?.days ?? null} durationMs={WEEK_REVEAL.dayMs} />
        <WeekRevealPlan
          hero={view.hero}
          rows={view.rows}
          delays={motion?.cards ?? null}
          durationMs={WEEK_REVEAL.cardMs}
          rise={WEEK_REVEAL.rise}
        />
      </View>
    </Screen>
  );
};

const styles = StyleSheet.create({
  lead: { flexDirection: "row", alignItems: "center", gap: grid.x4 },
  title: { flex: 1 },
  plan: { marginTop: layout.section, gap: layout.section },
});

export default WeekRevealScreen;
