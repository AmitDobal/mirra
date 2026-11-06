import type { ExerciseListItem } from "@mirra/contracts";
import { useEffect, useState } from "react";

import { getLibraryExercise, type LibraryExercise } from "@/lib/api/exercise-library";
import { errorMessage, logger } from "@/lib/logger";

import { EXERCISE_CATALOG, GENERIC_STEPS, type CatalogEntry } from "./catalog";
import { entryFromLibrary, recallItem } from "./library-item";

export type LibraryEntryState =
  | { readonly status: "idle" | "loading" | "missing" }
  | { readonly status: "ready"; readonly entry: CatalogEntry };

/** Detail response → list row shape (old servers omit the AMI-200 fields). */
const toItem = (e: LibraryExercise): ExerciseListItem => {
  const primary = e.muscles.find((m) => m.role === "primary") ?? e.muscles[0];
  return {
    canonicalId: e.canonicalId,
    name: e.name,
    pattern: e.pattern,
    movement: e.movement ?? "isolation",
    level: e.level ?? "intermediate",
    primaryMuscle: primary?.id ?? "abs",
    muscles: [...e.muscles],
    equipment: [...e.equipment],
    scoring: e.scoring,
    bodyweight: e.bodyweight ?? false,
    loadPerHand: e.loadPerHand ?? false,
    ranked: e.ranked,
    cue: e.cue ?? "",
  };
};

/** Immediate answer: a rich seeded entry (photos, steps), else a remembered list row. */
const resolveNow = (id: string): CatalogEntry | null => {
  const seeded = EXERCISE_CATALOG.find((e) => e.canonicalId === id);
  if (seeded) return seeded;
  const row = recallItem(id);
  return row ? entryFromLibrary(row, GENERIC_STEPS) : null;
};

/** S26 entry for an API library id (AMI-200 hub rows). Fetches only on a cold deep link. */
export const useLibraryEntry = (libraryId: string | undefined): LibraryEntryState => {
  const [state, setState] = useState<LibraryEntryState>(() => {
    if (!libraryId) return { status: "idle" };
    const now = resolveNow(libraryId);
    return now ? { status: "ready", entry: now } : { status: "loading" };
  });

  useEffect(() => {
    if (!libraryId) return setState({ status: "idle" });
    const now = resolveNow(libraryId);
    if (now) return setState({ status: "ready", entry: now });
    let alive = true;
    setState({ status: "loading" });
    getLibraryExercise(libraryId)
      .then((e) => alive && setState({ status: "ready", entry: entryFromLibrary(toItem(e), GENERIC_STEPS) }))
      .catch((err: unknown) => {
        logger.warn("exercise.library_entry.failed", { message: errorMessage(err) });
        if (alive) setState({ status: "missing" });
      });
    return () => {
      alive = false;
    };
  }, [libraryId]);

  return state;
};
