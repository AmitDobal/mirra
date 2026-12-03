import type { PlanExercise, PlanWorkout } from "@/lib/api";
import type { ApiTierChange } from "@/lib/api/strength-exercise";

import { IDLE_REST, type RestState } from "./rest-timer-model";
import { DEFAULT_REPS, type SessionSource, type SetDraft, type SetSlot } from "./workout-persist";
import type { LoggedSets } from "./workout-volume";

/** Live-workout store shape and its idle state (split from `workout-store.ts`, AMI-237). */
export type WorkoutState = {
  readonly sessionId: string | null;
  /** "pending" while the session row opens in the background (HUD is already live). */
  readonly sessionSource: SessionSource | "pending";
  readonly workoutTitle: string;
  readonly exercises: readonly PlanExercise[];
  readonly exerciseIndex: number;
  readonly setIndex: number;
  readonly sets: readonly SetSlot[];
  readonly draft: SetDraft;
  /** Set number being edited (a logged chip), else null. */
  readonly editingSet: number | null;
  readonly paused: boolean;
  readonly startedAt: number | null;
  readonly pausedTotalMs: number;
  /** When current pause began; null if running. */
  readonly pauseStartedAt: number | null;
  readonly kcal: number;
  readonly rpe: number | null;
  readonly finished: boolean;
  readonly durationMin: number;
  /** Tier promotions from the complete response (S38); empty = plain S17. */
  readonly tierChanges: readonly ApiTierChange[];
  /** Every set logged this session (kg × reps), for the S17 volume. */
  readonly logged: LoggedSets;
  /** s63 rest ring (timestamps): lives here so closing / reopening the HUD keeps a running rest. */
  readonly rest: RestState;
  readonly setRest: (next: (rest: RestState) => RestState) => void;
  /** Sync: the HUD can render (and navigate) at once; the session opens in the background. */
  readonly start: (workout: PlanWorkout | null, focusExerciseId?: string) => Promise<void>;
  /** Jump to one exercise; starts a session first if none is active. */
  readonly openExercise: (workout: PlanWorkout | null, exerciseId: string) => Promise<void>;
  readonly logSet: () => Promise<void>;
  readonly adjustDraft: (field: keyof SetDraft, delta: number) => void;
  readonly setDraftValue: (field: keyof SetDraft, value: number) => void;
  /** Tap a chip: logged → edit it; current → back to logging. */
  readonly selectSet: (n: number) => void;
  readonly togglePause: () => void;
  /** Elapsed active seconds (excludes pause time). */
  readonly elapsedSec: () => number;
  readonly skipExercise: () => void;
  readonly swapExercise: () => void;
  readonly setRpe: (rpe: number) => void;
  readonly finish: () => Promise<void>;
  /** S17 Done: finish in the background, then reset unless a new workout started. */
  readonly close: () => void;
  readonly reset: () => void;
};

export const empty = {
  sessionId: null as string | null,
  sessionSource: "none" as SessionSource | "pending",
  workoutTitle: "No workout",
  exercises: [] as PlanExercise[],
  exerciseIndex: 0,
  setIndex: 1,
  sets: [] as SetSlot[],
  draft: { weightKg: 0, reps: DEFAULT_REPS } as SetDraft,
  editingSet: null as number | null,
  paused: false,
  startedAt: null as number | null,
  pausedTotalMs: 0,
  pauseStartedAt: null as number | null,
  kcal: 0,
  rpe: null as number | null,
  finished: false,
  durationMin: 0,
  tierChanges: [] as readonly ApiTierChange[],
  logged: {} as LoggedSets,
  rest: IDLE_REST as RestState,
};
