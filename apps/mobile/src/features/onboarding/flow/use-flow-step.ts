/**
 * Route hook (AMI-186): `const flow = useFlowStep("target")` → `flow.index / flow.total`
 * for the header and `flow.next()` for Continue (→ `generating` after the last step).
 */
import { router, type Href } from "expo-router";
import { useMemo } from "react";

import { haptics } from "@/lib/haptics";

import { useOnboardingStore } from "../store";
import { ctxFromAnswers, type FlowCtx } from "./flow-ctx";
import type { QuizStepId } from "./flow-table";
import { resolveQuiz, variantFor } from "./resolve-flow";

export type FlowStepHandle = {
  readonly index: number;
  readonly total: number;
  readonly variant: string | null;
  readonly ctx: FlowCtx;
  /** `step()` haptic, then push the resolved next route (latest answers at press time). */
  next: () => void;
};

export const useFlowStep = (id: QuizStepId): FlowStepHandle => {
  const goal = useOnboardingStore((s) => s.goal);
  const sex = useOnboardingStore((s) => s.sex);
  const experience = useOnboardingStore((s) => s.experience);
  const age = useOnboardingStore((s) => s.age);

  return useMemo(() => {
    const answers = { goal, sex, experience, age };
    const quiz = resolveQuiz(answers);
    const ctx = ctxFromAnswers(answers);
    return {
      index: quiz.indexOf(id),
      total: quiz.total,
      variant: variantFor(id, ctx),
      ctx,
      next: () => {
        // A setter may have run in the same handler (e.g. Skip): resolve from fresh state.
        const route = resolveQuiz(useOnboardingStore.getState()).nextRoute(id);
        haptics.step();
        router.push(route as Href);
      },
    };
  }, [id, goal, sex, experience, age]);
};
