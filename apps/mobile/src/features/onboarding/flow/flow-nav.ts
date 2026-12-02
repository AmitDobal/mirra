/**
 * Navigation decisions (AMI-194, arch v3 §1.2). Pure: a question pushes what follows it
 * (a give-back or the next question); a give-back *replaces* itself with the next
 * question, so Back from that question skips the give-back.
 */
import type { FlowAnswers } from "./flow-ctx";
import type { QuizStepId, ReflectId } from "./flow-table";
import { resolveQuiz } from "./resolve-flow";

export type FlowFrom =
  | { readonly kind: "question"; readonly id: QuizStepId }
  | { readonly kind: "reflect"; readonly id: ReflectId };

export type FlowMove = { readonly method: "push" | "replace"; readonly href: string };

export const advanceFrom = (from: FlowFrom, answers: FlowAnswers): FlowMove => {
  const quiz = resolveQuiz(answers);
  return from.kind === "question"
    ? { method: "push", href: quiz.nextRoute(from.id) }
    : { method: "replace", href: quiz.afterReflect(from.id) };
};

/** Old v2 route → v3 first split step (`body-stats` became sex/age/height/weight). */
export const LEGACY_REDIRECTS = { "body-stats": "/(onboarding)/sex" } as const;
