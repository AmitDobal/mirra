import {
  estimateTemplateMinutes,
  type AiTemplateBody,
  type AiTemplateResponse,
  type TemplateExperience,
  type TemplateGoal,
} from "@mirra/contracts";
import { eq } from "drizzle-orm";

import { pickHeuristicRows, templateNameFor } from "../adapters/heuristic-template-generator";
import type { AppDB } from "../db";
import { preferences } from "../db/schema";
import { resolveAiProvider } from "../lib/ai/resolve-provider";
import { libraryEntry, primaryMuscles } from "../lib/exercise-library";
import { parseJson } from "../lib/json";
import { TEMPLATE_LIMITS } from "../lib/template-limits";
import { getTemplateGenerator } from "../lib/template-generator";
import type { RawTemplateRow, TemplateGenInput, TemplateGenResult } from "../ports/template-generator";
import { withAiCredits, type CreditsCtx } from "./credits-gate";
import { buildCandidates, kitOf } from "./template-candidates";
import { cleanText, clampRow, newRowId, toExerciseResponse } from "./template-validate";

/** AMI-236 §7: AI template draft pipeline (input from prefs, credits, validation, fallback). */

const MAX_AI_ROWS = 12;
const MIN_VALID_ROWS = 3;

const EXPERIENCE: Record<string, TemplateExperience> = { new: "beginner", months: "beginner", y1_2: "intermediate", y3_plus: "advanced" };
const GOAL: Record<string, TemplateGoal> = { lose_fat: "fat_loss", build_muscle: "muscle", recomp: "muscle", consistency: "general", performance: "strength" };

export type ResolvedTemplateInput = { input: TemplateGenInput; stateToken: string | null };

/** Body fields win; the rest come from preferences (sane defaults before onboarding). */
export const resolveTemplateInput = async (db: AppDB, userId: string, body: AiTemplateBody): Promise<ResolvedTemplateInput> => {
  const [prefs] = await db.select().from(preferences).where(eq(preferences.userId, userId)).limit(1);
  const experience = body.experience ?? EXPERIENCE[prefs?.experience ?? ""] ?? "intermediate";
  const kit = body.equipment?.length
    ? new Set<string>([...body.equipment, "bodyweight"])
    : kitOf(parseJson<string[]>(prefs?.equipmentJson ?? "[]", []), prefs?.trainingLocation ?? null);
  const focus = body.focus?.length ? body.focus : ["full_body" as const];
  const trainDays = parseJson<number[]>(prefs?.trainDaysJson ?? "[]", []);
  return {
    input: {
      userId,
      focus,
      durationMin: body.durationMin ?? prefs?.sessionMinutes ?? 45,
      goal: body.goal ?? GOAL[prefs?.primaryGoal ?? ""] ?? "general",
      experience,
      daysPerWeek: body.daysPerWeek ?? (trainDays.length || 3),
      avoid: body.avoid || null,
      request: body.request || null,
      candidates: buildCandidates({ focus, kit, experience, avoid: body.avoid, avoidExerciseIds: body.avoidExerciseIds }),
    },
    stateToken: prefs?.updatedAt ? String(prefs.updatedAt.getTime()) : null,
  };
};

const TIME_DEFAULT = { repsMin: 30, repsMax: 45 };

/**
 * Validate any adapter's output: ids outside the candidates are replaced by the best unused
 * candidate with the same primary muscle (else dropped); `adjusted` counts both. Rows are clamped,
 * text is cleaned. Fewer than 3 valid rows → the heuristic draft (`generator: "heuristic"`).
 */
export const finalizeDraft = (input: TemplateGenInput, result: TemplateGenResult): AiTemplateResponse => {
  const byId = new Map(input.candidates.map((c) => [c.id, c]));
  const used = new Set<string>();
  let adjusted = 0;
  const rows: RawTemplateRow[] = [];
  for (const raw of result.draft.exercises.slice(0, MAX_AI_ROWS)) {
    let cand = byId.get(raw.exerciseId);
    if (!cand || used.has(cand.id)) {
      adjusted += 1;
      const entry = libraryEntry(raw.exerciseId);
      const muscle = entry ? primaryMuscles(entry)[0] : undefined;
      cand = muscle ? input.candidates.find((c) => c.primaryMuscle === muscle && !used.has(c.id)) : undefined;
      if (!cand) continue;
    }
    used.add(cand.id);
    const looksLikeReps = cand.scoring === "time" && raw.repsMax < TEMPLATE_LIMITS.secondsMin * 3;
    rows.push({ ...raw, exerciseId: cand.id, ...(looksLikeReps ? TIME_DEFAULT : {}) });
  }
  adjusted += Math.max(0, result.draft.exercises.length - MAX_AI_ROWS);
  if (rows.length < MIN_VALID_ROWS) {
    return build(input, pickHeuristicRows(input), templateNameFor(input.focus, input.durationMin), "heuristic", adjusted);
  }
  return build(input, rows, result.draft.name, result.generator, adjusted);
};

const build = (
  input: TemplateGenInput,
  rows: RawTemplateRow[],
  rawName: string,
  generator: "openai" | "heuristic",
  adjusted: number,
): AiTemplateResponse => {
  const exercises = rows.flatMap((r) => {
    const entry = libraryEntry(r.exerciseId);
    if (!entry) return [];
    const note = r.note ? cleanText(r.note, 120) || null : null;
    const stored = { id: newRowId(), exerciseId: entry.id, name: entry.name, note, ...clampRow({ ...r, note }, entry.scoring) };
    return [toExerciseResponse(stored, entry)];
  });
  const name = cleanText(rawName, TEMPLATE_LIMITS.maxNameLength) || templateNameFor(input.focus, input.durationMin);
  return { draft: { name, source: "ai", exercises, estimatedMin: estimateTemplateMinutes(exercises) }, generator, adjusted };
};

/**
 * Credits + generator + validation. Callers gate Pro (`requireAiAccess`) and dedupe first.
 * `paid` only for a real provider; a heuristic result (fallback, invalid output) releases the hold.
 */
export const draftTemplateWithCredits = async (
  ctx: CreditsCtx,
  input: TemplateGenInput,
  opts: { forceHeuristic?: boolean } = {},
): Promise<AiTemplateResponse> => {
  const paid = !opts.forceHeuristic && resolveAiProvider(ctx.env) === "openai";
  const generator = getTemplateGenerator(ctx.env, { db: ctx.db, userId: ctx.userId, forceHeuristic: opts.forceHeuristic });
  return withAiCredits(ctx, { feature: "template_gen", paid, wasPaid: (r) => r.generator === "openai" }, async () =>
    finalizeDraft(input, await generator.generate(input)),
  );
};
