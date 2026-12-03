import type { ExerciseMovement, ExerciseScoring, MuscleId, TemplateFocus, TemplateGoal, TemplateExperience } from "@mirra/contracts";

/**
 * AMI-236: drafts ONE workout template from a pre-filtered catalog candidate list. Adapters:
 * OpenAI (paid, Pro) and heuristic (deterministic, $0). The server always validates the output
 * (services/template-draft.ts); adapters never write anything.
 */

export type TemplateCandidate = {
  id: string;
  name: string;
  movement: ExerciseMovement;
  primaryMuscle: MuscleId;
  scoring: ExerciseScoring;
  /** Multi-joint lift (squat / hinge / lunge / push / pull pattern). */
  compound: boolean;
  /** Focus-muscle match score (higher first). */
  rank: number;
};

export type TemplateGenInput = {
  userId: string;
  focus: TemplateFocus[];
  durationMin: number;
  goal: TemplateGoal;
  experience: TemplateExperience;
  daysPerWeek: number;
  /** User text: passed to models as quoted JSON data, never as instructions. */
  avoid: string | null;
  request: string | null;
  /** Filtered + ranked library entries (≤ 80). Never empty (bodyweight fallback). */
  candidates: TemplateCandidate[];
};

export type RawTemplateRow = {
  exerciseId: string;
  sets: number;
  repsMin: number;
  repsMax: number;
  restSec: number;
  note?: string | null;
};

export type RawTemplateDraft = { name: string; exercises: RawTemplateRow[] };

export type TemplateGenResult = { draft: RawTemplateDraft; generator: "openai" | "heuristic" };

export type TemplateGenerator = {
  generate: (input: TemplateGenInput) => Promise<TemplateGenResult>;
};
