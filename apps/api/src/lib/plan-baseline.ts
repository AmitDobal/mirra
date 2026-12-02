/**
 * AMI-188: plans for users who gave a strength baseline (goal "Get stronger").
 * Upper/lower days are built around the main barbell lifts so the starting loads land on them.
 * Without a baseline none of this runs (old behavior).
 */
import type { GeneratedExercise, GeneratedWorkout } from "../ports/plan-generator";
import { matchExerciseName } from "./exercise-library";
import { loadText, type StartingLoad } from "./strength/starting-loads";

const BARBELL = ["full_gym", "barbell"];

/** Empty equipment (unknown) = full gym, same rule as `fitToEquipment`. */
const hasBarbell = (equipment: readonly string[] | undefined): boolean =>
  !equipment || equipment.length === 0 || equipment.some((e) => BARBELL.includes(e));

/**
 * Strength upper/lower templates. Without a barbell the names fall back to the generic
 * templates, which `fitToEquipment` then swaps for the user's kit (and no load is attached).
 */
export const strengthTemplates = (
  equipment: readonly string[] | undefined,
): Readonly<Record<string, GeneratedExercise[]>> => {
  const bb = hasBarbell(equipment);
  return {
    upper: [
      { name: bb ? "Bench press" : "Bench / floor press", cue: "Shoulder blades pinned", targetSets: 4, targetReps: "5-6", restSec: 150, swapGroup: "press" },
      { name: "Row", cue: "Pull elbows", targetSets: 3, targetReps: "6-8", restSec: 120, swapGroup: "row" },
      { name: "Overhead press", cue: "Ribs down", targetSets: 3, targetReps: "6-8", restSec: 120, swapGroup: "press" },
      { name: "Lat pulldown / pull-up", targetSets: 3, targetReps: "6-10", restSec: 90, swapGroup: "pull" },
    ],
    lower: [
      { name: bb ? "Back squat" : "Squat", cue: "Brace, then descend", targetSets: 4, targetReps: "5-6", restSec: 180, swapGroup: "squat" },
      { name: bb ? "Deadlift" : "Romanian deadlift", cue: "Bar close to shins", targetSets: 3, targetReps: "4-5", restSec: 180, swapGroup: "hinge" },
      { name: "Split squat", targetSets: 2, targetReps: "8/leg", restSec: 90, swapGroup: "lunge" },
      { name: "Plank", targetSets: 2, targetReps: "30-45s", restSec: 45, swapGroup: "core" },
    ],
  };
};

const START_RE = /\s*(?:·\s*)?Start ~?[\d.]+ (?:kg|lb)\.?$/;

/** Library id of a plan exercise name, or null (pure, no AI). */
const liftIdOf = (name: string): string | null => matchExerciseName(name)?.entry.id ?? null;

/**
 * Put the starting load in the cue of every exercise that is one of the baseline lifts.
 * Idempotent; other exercises are unchanged. Used by the heuristic and the OpenAI adapters.
 * Barbell numbers only: without a barbell (equipment listed, none of it a barbell) nothing is attached.
 */
export const applyStartingLoads = (
  workouts: readonly GeneratedWorkout[],
  loads: readonly StartingLoad[] | undefined,
  opts: { units?: string | null; equipment?: readonly string[] } = {},
): GeneratedWorkout[] => {
  if (!loads || loads.length === 0 || !hasBarbell(opts.equipment)) return [...workouts];
  const units = opts.units;
  const byLift = new Map(loads.map((l) => [l.lift as string, l.kg]));
  return workouts.map((w) => ({
    ...w,
    exercises: w.exercises.map((ex) => {
      const id = liftIdOf(ex.name);
      const kg = id ? byLift.get(id) : undefined;
      if (kg == null) return ex;
      const base = (ex.cue ?? "").replace(START_RE, "").trim();
      const start = `Start ${loadText(kg, units)}`;
      return { ...ex, cue: base ? `${base} · ${start}` : start };
    }),
  }));
};

/** Parse the `prefsJson.startingLoads` bundle defensively (adapters only see JSON). */
export const startingLoadsFromPrefs = (raw: unknown): StartingLoad[] =>
  Array.isArray(raw)
    ? raw.filter(
        (x): x is StartingLoad =>
          !!x && typeof x === "object" && typeof (x as StartingLoad).lift === "string" && (x as StartingLoad).kg > 0,
      )
    : [];
