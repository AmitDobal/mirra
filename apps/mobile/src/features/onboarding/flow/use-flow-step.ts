/**
 * Route hook (AMI-186, v3 AMI-194): `const flow = useFlowStep("target")` → `flow.index /
 * flow.total` for the header and `flow.next()` for Continue (→ a give-back, the next
 * question, or `generating` after the last step).
 */
import { router, type Href } from "expo-router";
import { useMemo } from "react";

import { haptics } from "@/lib/haptics";

import { useOnboardingStore } from "../store";
import { ctxFromAnswers, type FlowCtx } from "./flow-ctx";
import { advanceFrom } from "./flow-nav";
import type { QuizStepId, ReflectId } from "./flow-table";
import { isAutoStep, resolveQuiz, variantFor } from "./resolve-flow";

export type FlowStepHandle = {
  readonly index: number;
  readonly total: number;
  readonly variant: string | null;
  readonly ctx: FlowCtx;
  /** Single-pick step: advances on pick, no CTA. */
  readonly auto: boolean;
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
      auto: isAutoStep(id),
      next: () => {
        // A setter may have run in the same handler (e.g. Skip): resolve from fresh state.
        const move = advanceFrom({ kind: "question", id }, useOnboardingStore.getState());
        haptics.step();
        router.push(move.href as Href);
      },
    };
  }, [id, goal, sex, experience, age]);
};

/** Give-back exit: replace with the next question so Back skips the give-back. */
export const leaveReflect = (id: ReflectId): void => {
  const move = advanceFrom({ kind: "reflect", id }, useOnboardingStore.getState());
  router.replace(move.href as Href);
};
