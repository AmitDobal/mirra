import type { ImageSourcePropType } from "react-native";

import {
  s25ExerciseHub,
  s26ExerciseDetail,
  s27ExerciseSwapAdd,
  s36ExerciseAnatomyV2,
} from "../../../assets/stitch";
import raw from "@/content/exercise-catalog.json";
import type { PlanExercise } from "@/lib/api";

export type CatalogPattern = "push" | "pull" | "legs" | "core";
export type CatalogEquipment =
  | "Barbell"
  | "Dumbbells"
  | "Cables"
  | "Machine"
  | "Bodyweight"
  | "Kettlebell"
  | "Bands"
  | "Medicine ball";

type ThumbKey =
  | "hero"
  | "bench"
  | "row"
  | "rdl"
  | "ohp"
  | "pushdown"
  | "dbPress"
  | "machinePress"
  | "pushup"
  | "cableFly"
  | "inclineDb";

export type CatalogStep = { readonly title: string; readonly body: string };

export type CatalogEntry = {
  readonly id: string;
  /** API exercise library id (`bench_press`); null for a plan lift we could not match. */
  readonly canonicalId: string | null;
  readonly name: string;
  readonly pattern: CatalogPattern;
  readonly muscle: string;
  readonly equipment: CatalogEquipment;
  readonly level: string;
  readonly kind: string;
  readonly sets: number;
  readonly reps: string;
  readonly restSec: number;
  readonly thumb: ThumbKey;
  readonly cue: string;
  /** One-line reason shown when this lift is offered as a swap. */
  readonly why: string;
  readonly muscles: readonly { readonly name: string; readonly pct: number }[];
  readonly steps: readonly CatalogStep[];
};

type RawEntry = Omit<CatalogEntry, "muscles" | "steps"> & {
  readonly muscles: readonly (readonly [string, number])[];
  readonly steps: readonly (readonly [string, string])[];
};

export const EXERCISE_CATALOG: readonly CatalogEntry[] = (raw as unknown as RawEntry[]).map(
  (e) => ({
    ...e,
    muscles: e.muscles.map(([name, pct]) => ({ name, pct })),
    steps: e.steps.map(([title, body]) => ({ title, body })),
  }),
);

const THUMBS: Record<ThumbKey, ImageSourcePropType> = {
  hero: s26ExerciseDetail.hero,
  bench: s25ExerciseHub.bench,
  row: s25ExerciseHub.row,
  rdl: s25ExerciseHub.rdl,
  ohp: s25ExerciseHub.ohp,
  pushdown: s25ExerciseHub.pushdown,
  dbPress: s27ExerciseSwapAdd.dbPress,
  machinePress: s27ExerciseSwapAdd.machinePress,
  pushup: s27ExerciseSwapAdd.pushup,
  cableFly: s27ExerciseSwapAdd.cableFly,
  inclineDb: s27ExerciseSwapAdd.inclineDb,
};

export const thumbSource = (key: ThumbKey): ImageSourcePropType => THUMBS[key];

/** Wide detail hero: the S36 Stitch shot for the bench press, S26 for unmatched lifts, else the lift thumb. */
export const heroSource = (e: CatalogEntry): ImageSourcePropType =>
  e.id === "barbell-bench-press"
    ? s36ExerciseAnatomyV2.hero
    : e.thumb === "hero"
      ? s26ExerciseDetail.hero
      : THUMBS[e.thumb];

const normalize = (s: string) =>
  s
    .toLowerCase()
    .replace(/\bdb\b/g, "dumbbell")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

export const findCatalogById = (id: string): CatalogEntry | undefined =>
  EXERCISE_CATALOG.find((e) => e.id === id);

/** Match a plan exercise name to a catalog lift (exact, then contains either way). */
export const findCatalogByName = (name: string): CatalogEntry | undefined => {
  const n = normalize(name);
  if (!n) return undefined;
  return (
    EXERCISE_CATALOG.find((e) => normalize(e.name) === n) ??
    EXERCISE_CATALOG.find((e) => {
      const c = normalize(e.name);
      return c.includes(n) || n.includes(c);
    })
  );
};

export const GENERIC_STEPS: readonly CatalogStep[] = [
  { title: "Set Up", body: "Pick a load you can control and set your stance or seat before the first rep." },
  { title: "Brace", body: "Take a breath, brace your core, and keep your spine neutral." },
  { title: "Move With Control", body: "Lower for 2–3 seconds, pause briefly, then drive back up smoothly." },
];

const patternFromName = (name: string): CatalogPattern => {
  const n = normalize(name);
  if (/(row|pull|curl|lat|face)/.test(n)) return "pull";
  if (/(squat|deadlift|lunge|leg|calf|thrust|glute)/.test(n)) return "legs";
  if (/(plank|crunch|core|ab )/.test(n)) return "core";
  return "push";
};

/** Catalog entry for a plan lift; builds a generic one when the name is not seeded. */
export const entryForPlanExercise = (ex: PlanExercise): CatalogEntry => {
  const match = findCatalogByName(ex.name);
  if (match) return match;
  return {
    id: ex.id,
    canonicalId: ex.canonicalId ?? null,
    name: ex.name,
    pattern: patternFromName(ex.name),
    muscle: "Full body",
    equipment: "Bodyweight",
    level: "Custom",
    kind: "Custom",
    sets: ex.targetSets,
    reps: ex.targetReps,
    restSec: ex.restSec ?? 90,
    thumb: "hero",
    cue: ex.cue ?? "Move with control and keep your core braced.",
    why: "Your own lift.",
    muscles: [],
    steps: GENERIC_STEPS,
  };
};
