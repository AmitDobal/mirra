import type { TemplateFocus, TemplateGoal } from "@mirra/contracts";

import type {
  RawTemplateRow,
  TemplateCandidate,
  TemplateGenInput,
  TemplateGenerator,
} from "../ports/template-generator";

/**
 * AMI-236 heuristic template draft: deterministic, $0. Compounds first (one per movement), then
 * isolation for the focus muscles. Count = clamp(round(duration / 8), 4, 8). Sets / reps by goal.
 */

const FOCUS_LABEL: Record<TemplateFocus, string> = {
  full_body: "Full body",
  upper: "Upper body",
  lower: "Lower body",
  push: "Push",
  pull: "Pull",
  legs: "Legs",
  core: "Core",
  chest: "Chest",
  back: "Back",
  shoulders: "Shoulders",
  arms: "Arms",
  glutes: "Glutes",
};

/** "Upper body · 45 min" (also the name fallback for model drafts). */
export const templateNameFor = (focus: readonly TemplateFocus[], durationMin: number): string => {
  const label = focus.length ? focus.slice(0, 2).map((f) => FOCUS_LABEL[f]).join(" + ") : FOCUS_LABEL.full_body;
  return `${label} · ${durationMin} min`;
};

type Scheme = { sets: number; repsMin: number; repsMax: number; restSec: number };

const COMPOUND_SCHEME: Record<TemplateGoal, Scheme> = {
  strength: { sets: 5, repsMin: 3, repsMax: 5, restSec: 150 },
  muscle: { sets: 4, repsMin: 8, repsMax: 12, restSec: 90 },
  fat_loss: { sets: 3, repsMin: 12, repsMax: 15, restSec: 60 },
  general: { sets: 3, repsMin: 8, repsMax: 12, restSec: 75 },
};

const ISOLATION_SCHEME: Record<TemplateGoal, Scheme> = {
  strength: { sets: 3, repsMin: 6, repsMax: 8, restSec: 90 },
  muscle: { sets: 3, repsMin: 8, repsMax: 12, restSec: 90 },
  fat_loss: { sets: 3, repsMin: 12, repsMax: 15, restSec: 60 },
  general: { sets: 3, repsMin: 8, repsMax: 12, restSec: 75 },
};

/** Timed holds / carries: reps mean seconds. */
const TIME_SCHEME: Scheme = { sets: 3, repsMin: 30, repsMax: 45, restSec: 60 };

const MOVEMENT_ORDER = ["squat", "hinge", "horizontal_push", "horizontal_pull", "vertical_push", "vertical_pull", "lunge"];

export const exerciseCountFor = (durationMin: number): number => Math.min(8, Math.max(4, Math.round(durationMin / 8)));

const rowFor = (c: TemplateCandidate, goal: TemplateGoal): RawTemplateRow => {
  const s = c.scoring === "time" ? TIME_SCHEME : c.compound ? COMPOUND_SCHEME[goal] : ISOLATION_SCHEME[goal];
  return { exerciseId: c.id, sets: s.sets, repsMin: s.repsMin, repsMax: s.repsMax, restSec: s.restSec, note: null };
};

/** Pure pick used by the adapter and as the validation fallback. */
export const pickHeuristicRows = (input: Pick<TemplateGenInput, "candidates" | "durationMin" | "goal" | "focus">): RawTemplateRow[] => {
  const count = exerciseCountFor(input.durationMin);
  const picked: TemplateCandidate[] = [];
  const take = (c: TemplateCandidate | undefined) => {
    if (c && !picked.some((p) => p.id === c.id) && picked.length < count) picked.push(c);
  };
  const compoundCap = Math.ceil(count * 0.6);
  for (const movement of MOVEMENT_ORDER) {
    if (picked.length >= compoundCap) break;
    take(input.candidates.find((c) => c.movement === movement));
  }
  const fullBody = input.focus.length === 0 || input.focus.includes("full_body");
  if (fullBody || input.focus.includes("core")) take(input.candidates.find((c) => c.movement.startsWith("core")));
  // Isolation for the focus muscles, one per primary muscle first.
  const muscles = new Set(picked.map((p) => p.primaryMuscle));
  for (const c of input.candidates) {
    if (!c.compound && !muscles.has(c.primaryMuscle)) {
      take(c);
      muscles.add(c.primaryMuscle);
    }
  }
  for (const c of input.candidates) take(c);
  return picked.map((c) => rowFor(c, input.goal));
};

export const heuristicTemplateGenerator: TemplateGenerator = {
  generate: async (input) => ({
    draft: { name: templateNameFor(input.focus, input.durationMin), exercises: pickHeuristicRows(input) },
    generator: "heuristic",
  }),
};
