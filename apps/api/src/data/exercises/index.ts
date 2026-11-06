import type { ExerciseMeta, LibraryExercise } from "../../lib/exercise-library/types";
import { CORE_EXERCISES } from "./core";
import { CORE_EXTRA } from "./core-extra";
import { LEG_EXERCISES } from "./legs";
import { LEGS_EXTRA } from "./legs-extra";
import { CORE_META } from "./meta-core";
import { LEGS_META } from "./meta-legs";
import { PULL_META } from "./meta-pull";
import { PUSH_META } from "./meta-push";
import { PULL_EXERCISES } from "./pull";
import { PULL_EXTRA } from "./pull-extra";
import { PUSH_EXERCISES } from "./push";
import { PUSH_EXTRA } from "./push-extra";

/** [movement, level, cue] per id (AMI-200). The assert script fails on any entry without a row. */
export const EXERCISE_META: Readonly<Record<string, ExerciseMeta>> = {
  ...PUSH_META,
  ...PULL_META,
  ...LEGS_META,
  ...CORE_META,
};

const withMeta = (e: LibraryExercise): LibraryExercise => {
  const meta = EXERCISE_META[e.id];
  return meta ? { ...e, movement: meta[0], level: meta[1], cue: meta[2] } : e;
};

/**
 * Canonical exercise library (arch §3). Ids are stable: tiers and set logs key on them.
 * AMI-200 additions are appended after the originals so first-wins ties (swap picks) keep
 * their old answers.
 */
export const EXERCISE_LIBRARY: readonly LibraryExercise[] = [
  ...PUSH_EXERCISES,
  ...PULL_EXERCISES,
  ...LEG_EXERCISES,
  ...CORE_EXERCISES,
  ...PUSH_EXTRA,
  ...PULL_EXTRA,
  ...LEGS_EXTRA,
  ...CORE_EXTRA,
].map(withMeta);
