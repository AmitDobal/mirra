/**
 * AMI-188: onboarding focus areas (max 3) → a small weekly volume bias.
 * Per focus area: +1 set per week on the exercise that hits it most (capped like `scaleVolume`).
 * If no exercise in the week hits it, a 2-set bodyweight accessory goes on the shortest lift day
 * when the session has room. Never adds a lift day, so train days (AMI-184) are untouched.
 */
import type { FocusArea, MuscleId } from "@mirra/contracts";

import type { GeneratedExercise, GeneratedWorkout } from "../ports/plan-generator";
import { matchExerciseName } from "./exercise-library";

const FOCUS_MUSCLES: Record<FocusArea, readonly MuscleId[]> = {
  glutes: ["glutes"],
  legs: ["quads", "hamstrings", "adductors", "calves"],
  core: ["abs", "obliques"],
  arms: ["biceps", "triceps", "forearms"],
  shoulders: ["front_delts", "side_delts", "rear_delts"],
  back: ["lats", "upper_back", "traps", "lower_back"],
  chest: ["chest"],
};

/** Template swap groups, for names the library does not know (e.g. "Bench / floor press"). */
const FOCUS_GROUPS: Record<FocusArea, readonly string[]> = {
  glutes: ["hinge", "lunge"],
  legs: ["squat", "lunge", "calf"],
  core: ["core"],
  arms: ["arms", "tris"],
  shoulders: ["side", "rear"],
  back: ["row", "pull"],
  chest: ["push"],
};

/** Bodyweight, so they fit any equipment list. */
const ACCESSORY: Record<FocusArea, GeneratedExercise> = {
  glutes: { name: "Glute bridge", cue: "Squeeze at the top", targetSets: 2, targetReps: "12-15", restSec: 60, swapGroup: "hinge" },
  legs: { name: "Split squat", targetSets: 2, targetReps: "8/leg", restSec: 75, swapGroup: "lunge" },
  core: { name: "Dead bug", cue: "Low back stays down", targetSets: 2, targetReps: "8/side", restSec: 45, swapGroup: "core" },
  arms: { name: "Bench dip", targetSets: 2, targetReps: "8-12", restSec: 60, swapGroup: "tris" },
  shoulders: { name: "Pike push-up", targetSets: 2, targetReps: "6-10", restSec: 60, swapGroup: "press" },
  back: { name: "Inverted / towel row", targetSets: 2, targetReps: "8-12", restSec: 60, swapGroup: "row" },
  chest: { name: "Push-up", targetSets: 2, targetReps: "8-12", restSec: 60, swapGroup: "push" },
};

/** Share (0–100) of the exercise's work that lands on the focus area. */
const focusShare = (ex: GeneratedExercise, area: FocusArea): number => {
  const entry = matchExerciseName(ex.name)?.entry;
  if (entry) {
    const muscles = new Set<MuscleId>(FOCUS_MUSCLES[area]);
    return entry.muscles.filter((m) => muscles.has(m.id)).reduce((s, m) => s + m.pct, 0);
  }
  return ex.swapGroup && FOCUS_GROUPS[area].includes(ex.swapGroup) ? 40 : 0;
};

/** Below this an exercise does not count as training the area. */
const MIN_SHARE = 25;

type BiasOpts = { ageYears?: number | null; maxExercises: number };

/** Same per-exercise cap as `scaleVolume` (3 for minors, else 5). */
const setCapFor = (ageYears: number | null | undefined): number => (ageYears != null && ageYears < 18 ? 3 : 5);

export const applyFocusBias = (
  workouts: readonly GeneratedWorkout[],
  focusAreas: readonly string[] | undefined,
  { ageYears, maxExercises }: BiasOpts,
): GeneratedWorkout[] => {
  const out = workouts.map((w) => ({ ...w, exercises: w.exercises.map((e) => ({ ...e })) }));
  const areas = [...new Set(focusAreas ?? [])].filter((a): a is FocusArea => a in FOCUS_MUSCLES).slice(0, 3);
  if (areas.length === 0 || out.length === 0) return out;
  const cap = setCapFor(ageYears);
  const bumped = new Set<GeneratedExercise>();

  for (const area of areas) {
    let best: { ex: GeneratedExercise; share: number } | null = null;
    for (const w of out) {
      for (const ex of w.exercises) {
        const share = focusShare(ex, area);
        if (share >= MIN_SHARE && ex.targetSets < cap && !bumped.has(ex) && (!best || share > best.share)) {
          best = { ex, share };
        }
      }
    }
    if (best) {
      best.ex.targetSets += 1;
      bumped.add(best.ex);
      continue;
    }
    const hit = out.some((w) => w.exercises.some((ex) => focusShare(ex, area) >= MIN_SHARE));
    if (hit) continue; // trained already, just at the set cap
    const shortest = [...out].sort((a, b) => a.exercises.length - b.exercises.length)[0]!;
    if (shortest.exercises.length < maxExercises) shortest.exercises.push({ ...ACCESSORY[area] });
  }
  return out;
};

/** Same session-length limit as `scaleVolume` (3 / 4 / 6 exercises). */
export const maxExercisesFor = (minutes: number): number => (minutes <= 20 ? 3 : minutes <= 30 ? 4 : 6);
