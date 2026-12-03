/**
 * Workout editor rules (AMI-237): defaults, bounds, reorder, limits, dirty check and the save
 * body. Bounds mirror `packages/contracts/src/templates.ts` and workout-templates.md §3.
 * Pure: node tests import it.
 */
import type {
  CreateTemplateBody,
  ExerciseListItem,
  TemplateDraft,
  TemplateExercise,
  TemplateExerciseInput,
  WorkoutTemplate,
} from "@mirra/contracts";

export type EditorRow = {
  /** Local list key; equals the server row id for saved rows. */
  readonly key: string;
  /** Server row id (`tx_…`), sent back on PUT. Absent for new rows. */
  readonly id?: string;
  readonly exerciseId: string;
  readonly name: string;
  readonly scoring: TemplateExercise["scoring"];
  readonly missing: boolean;
  readonly sets: number;
  readonly repsMin: number;
  readonly repsMax: number;
  readonly restSec: number;
  readonly note: string;
};

export const BOUNDS = {
  sets: { min: 1, max: 10, step: 1 },
  reps: { min: 1, max: 50, step: 1 },
  /** Timed lifts: `repsMin` / `repsMax` are seconds. */
  seconds: { min: 5, max: 300, step: 5 },
  rest: { min: 0, max: 600, step: 15 },
  note: 200,
} as const;

export const FALLBACK_LIMITS = { maxTemplates: 50, maxExercises: 20, maxNameLength: 60 } as const;

const clamp = (n: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, Number.isFinite(n) ? Math.round(n) : min));

export const workBounds = (scoring: EditorRow["scoring"]) => (scoring === "time" ? BOUNDS.seconds : BOUNDS.reps);

/** Spec defaults: 3 sets, 8 to 12 reps, rest 90 s. Timed lifts: 30 to 45 s, rest 45 s. */
export const defaultDose = (scoring: EditorRow["scoring"]) =>
  scoring === "time"
    ? { sets: 3, repsMin: 30, repsMax: 45, restSec: 45 }
    : { sets: 3, repsMin: 8, repsMax: 12, restSec: 90 };

let seq = 0;
const newKey = (): string => `new_${Date.now().toString(36)}_${(seq += 1)}`;

type LibraryLift = Pick<ExerciseListItem, "canonicalId" | "name" | "scoring">;

export const rowFromLibrary = (item: LibraryLift): EditorRow => ({
  key: newKey(),
  exerciseId: item.canonicalId,
  name: item.name,
  scoring: item.scoring,
  missing: false,
  ...defaultDose(item.scoring),
  note: "",
});

const rowFromSaved = (e: TemplateExercise, keepId: boolean): EditorRow => ({
  key: keepId ? e.id : newKey(),
  ...(keepId ? { id: e.id } : {}),
  exerciseId: e.exerciseId,
  name: e.name,
  scoring: e.scoring,
  missing: e.missing,
  sets: e.sets,
  repsMin: e.repsMin,
  repsMax: e.repsMax,
  restSec: e.restSec,
  note: e.note ?? "",
});

export const rowsFromTemplate = (t: Pick<WorkoutTemplate, "exercises">): EditorRow[] =>
  t.exercises.map((e) => rowFromSaved(e, true));

/** Draft rows carry temp ids the server never stored: drop them. */
export const rowsFromDraft = (d: Pick<TemplateDraft, "exercises">): EditorRow[] =>
  d.exercises.map((e) => rowFromSaved(e, false));

export type AddResult = { readonly rows: EditorRow[]; readonly dropped: number };

/** Append picked lifts up to the cap; `dropped` is how many did not fit. */
export const addRows = (rows: readonly EditorRow[], picked: readonly EditorRow[], maxExercises: number): AddResult => {
  const room = Math.max(0, maxExercises - rows.length);
  return { rows: [...rows, ...picked.slice(0, room)], dropped: Math.max(0, picked.length - room) };
};

export const removeRow = (rows: readonly EditorRow[], key: string): EditorRow[] => rows.filter((r) => r.key !== key);

/** Move a row to index `to` (clamped). */
export const moveRow = (rows: readonly EditorRow[], key: string, to: number): EditorRow[] => {
  const from = rows.findIndex((r) => r.key === key);
  if (from < 0) return [...rows];
  const target = clamp(to, 0, rows.length - 1);
  if (target === from) return [...rows];
  const next = [...rows];
  const [row] = next.splice(from, 1);
  next.splice(target, 0, row!);
  return next;
};

export type RowPatch = Partial<Pick<EditorRow, "sets" | "repsMin" | "repsMax" | "restSec" | "note">>;

/** Apply a stepper or note change, clamped; the range never inverts (min pushes max and back). */
export const patchRow = (row: EditorRow, patch: RowPatch): EditorRow => {
  const work = workBounds(row.scoring);
  let repsMin = clamp(patch.repsMin ?? row.repsMin, work.min, work.max);
  let repsMax = clamp(patch.repsMax ?? row.repsMax, work.min, work.max);
  if (repsMin > repsMax) {
    if (patch.repsMin !== undefined) repsMax = repsMin;
    else repsMin = repsMax;
  }
  return {
    ...row,
    sets: clamp(patch.sets ?? row.sets, BOUNDS.sets.min, BOUNDS.sets.max),
    repsMin,
    repsMax,
    restSec: clamp(patch.restSec ?? row.restSec, BOUNDS.rest.min, BOUNDS.rest.max),
    note: (patch.note ?? row.note).replace(/\p{Cc}/gu, " ").slice(0, BOUNDS.note),
  };
};

/** Replace a row's lift (missing lift → swap): keeps sets and rest; a new scoring resets the range. */
export const swapRow = (row: EditorRow, item: LibraryLift): EditorRow => {
  const dose = row.scoring === item.scoring ? row : defaultDose(item.scoring);
  const { id: _dropped, ...rest } = row;
  return {
    ...rest,
    key: newKey(),
    exerciseId: item.canonicalId,
    name: item.name,
    scoring: item.scoring,
    missing: false,
    repsMin: dose.repsMin,
    repsMax: dose.repsMax,
  };
};

/** Typed name → what the field holds: no control characters, capped. */
export const cleanName = (raw: string, maxLength: number): string => raw.replace(/\p{Cc}/gu, "").slice(0, maxLength);

export type Validity = { readonly canSave: boolean; readonly reason: "name" | "empty" | "tooMany" | null };

export const validate = (name: string, rows: readonly EditorRow[], maxExercises: number): Validity => {
  if (!name.trim()) return { canSave: false, reason: "name" };
  if (rows.length === 0) return { canSave: false, reason: "empty" };
  if (rows.length > maxExercises) return { canSave: false, reason: "tooMany" };
  return { canSave: true, reason: null };
};

const toInput = (r: EditorRow): TemplateExerciseInput => ({
  ...(r.id ? { id: r.id } : {}),
  exerciseId: r.exerciseId,
  sets: r.sets,
  repsMin: r.repsMin,
  repsMax: r.repsMax,
  restSec: r.restSec,
  note: r.note.trim() ? r.note.trim() : null,
});

export const toExercises = (rows: readonly EditorRow[]): TemplateExerciseInput[] => rows.map(toInput);

export const toCreateBody = (
  name: string,
  rows: readonly EditorRow[],
  source: CreateTemplateBody["source"],
): CreateTemplateBody => ({ name: name.trim(), exercises: toExercises(rows), source });

/** Order, lifts, doses and name: everything the save would send. */
export const signature = (name: string, rows: readonly EditorRow[]): string =>
  JSON.stringify([
    name.trim(),
    rows.map((r) => [r.id ?? r.key, r.exerciseId, r.sets, r.repsMin, r.repsMax, r.restSec, r.note.trim()]),
  ]);

/** Drag distance → new index for a list of equal-height rows. */
export const dropIndex = (from: number, dy: number, stride: number, count: number): number =>
  clamp(from + Math.round(dy / Math.max(1, stride)), 0, Math.max(0, count - 1));
