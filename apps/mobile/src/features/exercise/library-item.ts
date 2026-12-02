/**
 * Pure helpers for AMI-200 library rows: API list item → S26 catalog entry, chip labels,
 * filter options, and an in-memory item cache so the detail screen opens instantly.
 * No React Native imports (node tests).
 */
import type { ExerciseListItem, LibraryEquipmentId, MuscleGroupId } from "@mirra/contracts";

import { MUSCLE_LABEL } from "@/features/anatomy/muscle-ids";

import type { CatalogEntry, CatalogEquipment, CatalogStep } from "./catalog";

export type MuscleChip = { readonly id: MuscleGroupId; readonly label: string };
export type EquipmentChip = { readonly id: LibraryEquipmentId; readonly label: string };

/** S25b muscle chip row (after "All"). */
export const MUSCLE_CHIPS: readonly MuscleChip[] = [
  { id: "chest", label: "Chest" },
  { id: "back", label: "Back" },
  { id: "shoulders", label: "Shoulders" },
  { id: "arms", label: "Arms" },
  { id: "legs", label: "Legs" },
  { id: "core", label: "Core" },
];

/** S25b equipment chip row. */
export const EQUIPMENT_CHIPS: readonly EquipmentChip[] = [
  { id: "barbell", label: "Barbell" },
  { id: "dumbbells", label: "Dumbbells" },
  { id: "cables", label: "Cables" },
  { id: "machines", label: "Machine" },
  { id: "bodyweight", label: "Bodyweight" },
  { id: "kettlebell", label: "Kettlebell" },
  { id: "bands", label: "Bands" },
];

const EQUIPMENT_LABEL: Readonly<Record<string, CatalogEquipment>> = {
  barbell: "Barbell",
  dumbbells: "Dumbbells",
  cables: "Cables",
  machines: "Machine",
  bodyweight: "Bodyweight",
  kettlebell: "Kettlebell",
  bands: "Bands",
  medicine_ball: "Medicine ball",
  bench: "Bodyweight",
};

/** First real piece of gear ("bench" alone reads as bodyweight). */
export const equipmentLabel = (ids: readonly string[]): CatalogEquipment =>
  EQUIPMENT_LABEL[ids.find((id) => id !== "bench") ?? "bodyweight"] ?? "Bodyweight";

export const primaryLabel = (item: Pick<ExerciseListItem, "primaryMuscle">): string => MUSCLE_LABEL[item.primaryMuscle];

const LEVEL: Record<ExerciseListItem["level"], string> = {
  beginner: "Beginner",
  intermediate: "Intermediate",
  advanced: "Advanced",
};

const KIND: Partial<Record<ExerciseListItem["movement"], string>> = {
  isolation: "Isolation",
  core_stability: "Stability",
  core_flexion: "Core",
  rotation: "Rotation",
  carry: "Carry",
  power: "Power",
  conditioning: "Conditioning",
};

/** Default dose by scoring (mirrors API `defaultDose`). */
export const doseFor = (scoring: ExerciseListItem["scoring"]) =>
  scoring === "time"
    ? { sets: 3, reps: "30-45s", restSec: 45 }
    : scoring === "load"
      ? { sets: 3, reps: "8-12", restSec: 90 }
      : { sets: 3, reps: "10-15", restSec: 60 };

type Thumb = CatalogEntry["thumb"];

/** Photo for a library lift without its own S25 shot: closest Stitch photo by muscle + gear. */
export const thumbFor = (item: Pick<ExerciseListItem, "primaryMuscle" | "equipment" | "pattern">): Thumb => {
  const gear = item.equipment[0];
  switch (item.primaryMuscle) {
    case "chest":
      return gear === "dumbbells" ? "dbPress" : gear === "machines" ? "machinePress" : gear === "cables" ? "cableFly" : gear === "bodyweight" ? "pushup" : "bench";
    case "front_delts":
    case "side_delts":
      return "ohp";
    case "triceps":
      return "pushdown";
    case "lats":
    case "upper_back":
    case "rear_delts":
    case "biceps":
    case "traps":
      return "row";
    case "hamstrings":
    case "glutes":
    case "lower_back":
      return "rdl";
    default:
      return item.pattern === "push" ? "pushup" : "hero";
  }
};

export const LIBRARY_ID_PREFIX = "lib:";

/** S26 entry for a library lift. Steps: the cue first, then the generic protocol. */
export const entryFromLibrary = (item: ExerciseListItem, steps: readonly CatalogStep[]): CatalogEntry => {
  const dose = doseFor(item.scoring);
  return {
    id: `${LIBRARY_ID_PREFIX}${item.canonicalId}`,
    canonicalId: item.canonicalId,
    name: item.name,
    pattern: item.pattern,
    muscle: primaryLabel(item),
    equipment: equipmentLabel(item.equipment),
    level: LEVEL[item.level],
    kind: KIND[item.movement] ?? "Compound",
    ...dose,
    thumb: thumbFor(item),
    cue: item.cue,
    why: `Trains ${primaryLabel(item).toLowerCase()} with the same pattern.`,
    muscles: item.muscles.map((m) => ({ name: MUSCLE_LABEL[m.id], pct: m.pct })),
    steps: item.cue ? [{ title: "Key cue", body: item.cue }, ...steps] : steps,
  };
};

const ITEMS = new Map<string, ExerciseListItem>();
const MAX_ITEMS = 600;

/** Remember list rows (bounded) so S26 can render a library lift before any fetch. */
export const rememberItems = (items: readonly ExerciseListItem[]): void => {
  for (const it of items) {
    ITEMS.delete(it.canonicalId);
    ITEMS.set(it.canonicalId, it);
  }
  while (ITEMS.size > MAX_ITEMS) ITEMS.delete(ITEMS.keys().next().value!);
};

export const recallItem = (canonicalId: string): ExerciseListItem | undefined => ITEMS.get(canonicalId);
