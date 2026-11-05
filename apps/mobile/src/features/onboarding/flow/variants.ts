/**
 * Sex / goal / age variants (AMI-186, arch §2.4, §2.5): physique order, focus-area order,
 * people-imagery mode. Same 5 physique ids for everyone (no contract change). Pure.
 */
import type { FocusAreaId, GoalId, PhysiqueId, SexId } from "../types";
import type { FlowCtx } from "./flow-ctx";

/** People imagery: `mixed` alternates F/M/F on card rows; single heroes use the motion poster. */
export type ImageryMode = "female" | "male" | "mixed";

export const imageryModeForSex = (sex: SexId | null): ImageryMode => {
  if (sex === "female") return "female";
  if (sex === "male") return "male";
  return "mixed";
};

/** Card `index` gender under a mode (mixed → F, M, F, M…). */
export const cardGender = (mode: ImageryMode, index: number): "female" | "male" =>
  mode === "mixed" ? (index % 2 === 0 ? "female" : "male") : mode;

const PHYSIQUE_BASE: readonly PhysiqueId[] = ["lean_cut", "athletic", "muscular", "toned", "strong"];

const PHYSIQUE_BY_SEX: Record<"female" | "male", readonly PhysiqueId[]> = {
  female: ["toned", "lean_cut", "athletic", "strong", "muscular"],
  male: ["lean_cut", "muscular", "athletic", "strong", "toned"],
};

/** `prefer_not`: first item follows the goal (§2.3). Physique is hidden for `consistent`. */
const PHYSIQUE_LEAD_BY_GOAL: Record<GoalId, PhysiqueId> = {
  lose_fat: "lean_cut",
  build_muscle: "muscular",
  recomp: "athletic",
  performance: "strong",
  consistent: "athletic",
};

const lead = (first: PhysiqueId, list: readonly PhysiqueId[]): PhysiqueId[] => [
  first,
  ...list.filter((id) => id !== first),
];

/** Physique option order: by sex, else goal-led; seniors start with `strong`. */
export const physiqueOrder = (ctx: FlowCtx): PhysiqueId[] => {
  const bySex = ctx.sex === "female" || ctx.sex === "male" ? PHYSIQUE_BY_SEX[ctx.sex] : null;
  const order = bySex ? [...bySex] : lead(PHYSIQUE_LEAD_BY_GOAL[ctx.goal], PHYSIQUE_BASE);
  return ctx.ageBand === "senior" ? lead("strong", order) : order;
};

const FOCUS_BY_SEX: Record<"female" | "male" | "neutral", readonly FocusAreaId[]> = {
  female: ["glutes", "legs", "core", "arms", "shoulders", "back", "chest"],
  male: ["chest", "arms", "shoulders", "back", "core", "legs", "glutes"],
  neutral: ["legs", "back", "chest", "shoulders", "arms", "core", "glutes"],
};

export const MAX_FOCUS_AREAS = 3;

export const focusAreaOrder = (sex: SexId | null): readonly FocusAreaId[] =>
  FOCUS_BY_SEX[sex === "female" || sex === "male" ? sex : "neutral"];

/** Toggle with the max-3 cap (a 4th pick is ignored). */
export const toggleFocusArea = (list: readonly FocusAreaId[], id: FocusAreaId): FocusAreaId[] => {
  if (list.includes(id)) return list.filter((x) => x !== id);
  return list.length >= MAX_FOCUS_AREAS ? [...list] : [...list, id];
};

/** Cycle toggle only renders for female users. */
export const showsCycleToggle = (sex: SexId | null): boolean => sex === "female";
