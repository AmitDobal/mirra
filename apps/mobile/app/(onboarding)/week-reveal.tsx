import { router, useFocusEffect } from "expo-router";
import { ChevronLeft } from "lucide-react-native";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { brandCopy } from "@/content/onboarding-v3/brand";
import { goalCopy } from "@/content/goal";
import { OnboardingShell, useOnboardingStore } from "@/features/onboarding";
import { VoltSpot } from "@/features/onboarding/components/VoltSpot";
import { WeekRevealDays } from "@/features/onboarding/components/WeekRevealDays";
import { WeekRevealFooter } from "@/features/onboarding/components/WeekRevealFooter";
import { WeekRevealPlan } from "@/features/onboarding/components/WeekRevealPlan";
import { WEEK_REVEAL, weekRevealPlan } from "@/features/onboarding/reveal-motion";
import { loadWeekPlanFromDb } from "@/features/onboarding/services/plan-persist";
import { fromApiPlan } from "@/features/onboarding/services/week-reveal-map";
import type { OnboardingWeekPlan } from "@/features/onboarding/types";
import { buildWeekRevealView } from "@/features/onboarding/week-reveal-view";
import { VoltBubble, volt } from "@/features/volt";
import { getCurrentPlan } from "@/lib/api";
import { success } from "@/lib/haptics";
import { usePlanStore } from "@/stores/plan-store";
import { color, radius, space } from "@/theme/tokens";
import { useReducedMotion } from "@/ui/motion";

/**
 * S12c week reveal with Volt (AMI-191, arch onboarding-v3-volt §6): Volt cheers in the quiz
 * spot with "Your week is ready.", the day pills fill in 40 ms apart, the hero + two workout
 * rows rise in, one `success()` haptic on arrival. Reduced motion: static, haptic kept.
 */
const WeekRevealScreen = () => {
  const reduced = useReducedMotion();
  const trainingDays = useOnboardingStore((s) => s.trainingDays);
  const storePlan = useOnboardingStore((s) => s.weekPlan);
  const planStore = usePlanStore((s) => s.plan);
  const setPlan = usePlanStore((s) => s.setPlan);
  const [extra, setExtra] = useState<OnboardingWeekPlan | null>(null);
  const [cheer, setCheer] = useState(0);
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

  // Own in-row Volt (cheer on arrival); the layout's persistent Volt stays hidden here.
  useFocusEffect(
    useCallback(() => {
      volt.setSlot("hidden");
      setCheer((n) => n + 1);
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

  const header = (
    <View style={styles.top}>
      {router.canGoBack() ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={goalCopy.screen.back}
          onPress={() => router.back()}
          style={styles.back}
        >
          <ChevronLeft size={20} color={color.onSurface} />
        </Pressable>
      ) : null}
    </View>
  );

  return (
    <OnboardingShell header={header} footer={<WeekRevealFooter />}>
      <View style={styles.voltRow}>
        <VoltSpot state="cheer" trigger={cheer} celebrate={null} reducedMotion={reduced} />
        <VoltBubble text={brandCopy.weekReveal.bubble} inset={false} style={styles.bubble} />
      </View>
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
  // s12c: the bubble spans to the right margin.
  bubble: { flex: 1, marginLeft: 12, marginRight: 0 },
  plan: { marginTop: space.lg + 4 },
});

export default WeekRevealScreen;
