/**
 * YOU section view models (AMI-195, Stitch s05d–s06h). Pure: rulers, wheel tiers, unit
 * conversion, sex defaults, pace ETAs, physique art and Volt glances. `node --test` covers it.
 */
import { goalEngine, previewGoal } from "@mirra/contracts";

import { shortDate, weightDeltaBetween, weightText } from "@/features/goal/goal-format";
import { cmToFtIn, ftInToCm } from "@/features/you/profile-format";

import { cardGender, imageryModeForSex } from "../../flow/variants";
import { toGoalPreviewAnswers, timelineKind, type GoalSource } from "../../goal-preview";
import { HEIGHT_MAX_CM, HEIGHT_MIN_CM } from "../../height-input";
import type { MuscleId } from "../../../anatomy/muscle-ids";
import { FOCUS_MUSCLES, LB_PER_KG } from "../../quiz-v2-model";
import type { FocusAreaId, HeightUnit, PaceId, SexId, WeightUnit } from "../../types";

export const AGE_MIN = 13;
export const AGE_MAX = 90;
export const WEIGHT_MIN_KG = 35;
export const WEIGHT_MAX_KG = 250;

/** Integer ruler: one snap per value; `sub` decorative ticks between values; tall + label marks. */
export type RulerSpec = {
  readonly min: number;
  readonly max: number;
  /** pt between two values. */
  readonly stepPx: number;
  readonly sub: number;
  readonly majorEvery: number;
  readonly labelEvery: number;
};

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Height ruler in inches (ft) or cm. ft: one labelled tick per inch, 2 sub ticks (Stitch s05e). */
export const heightSpec = (unit: HeightUnit): RulerSpec =>
  unit === "ft"
    ? { min: Math.ceil(HEIGHT_MIN_CM / 2.54), max: Math.floor(HEIGHT_MAX_CM / 2.54), stepPx: 48, sub: 2, majorEvery: 1, labelEvery: 1 }
    : { min: HEIGHT_MIN_CM, max: HEIGHT_MAX_CM, stepPx: 10, sub: 0, majorEvery: 5, labelEvery: 5 };

/** Weight ruler in whole lb or kg: tick every 8 pt, tall + label every 5th (Stitch s05f). */
export const weightSpec = (unit: WeightUnit, minKg = WEIGHT_MIN_KG, maxKg = WEIGHT_MAX_KG): RulerSpec =>
  unit === "lb"
    ? { min: Math.ceil(minKg * LB_PER_KG), max: Math.floor(maxKg * LB_PER_KG), stepPx: 8, sub: 0, majorEvery: 5, labelEvery: 5 }
    : { min: Math.ceil(minKg), max: Math.floor(maxKg), stepPx: 8, sub: 0, majorEvery: 5, labelEvery: 5 };

export const rulerClamp = (spec: RulerSpec, v: number): number => clamp(Math.round(v), spec.min, spec.max);
export const rulerOffset = (spec: RulerSpec, v: number): number => (rulerClamp(spec, v) - spec.min) * spec.stepPx;
export const rulerValueAt = (spec: RulerSpec, offset: number): number =>
  rulerClamp(spec, spec.min + Math.round(offset / spec.stepPx));
export const rulerWidth = (spec: RulerSpec): number => (spec.max - spec.min) * spec.stepPx;

export type RulerTick = { readonly x: number; readonly major: boolean; readonly label: number | null };

/** Every tick of a ruler (value ticks + sub ticks), x from the first value. */
export const rulerTicks = (spec: RulerSpec): RulerTick[] => {
  const out: RulerTick[] = [];
  for (let v = spec.min; v <= spec.max; v += 1) {
    const x = (v - spec.min) * spec.stepPx;
    out.push({ x, major: v % spec.majorEvery === 0, label: v % spec.labelEvery === 0 ? v : null });
    if (v < spec.max) for (let k = 1; k <= spec.sub; k += 1) out.push({ x: x + (k * spec.stepPx) / (spec.sub + 1), major: false, label: null });
  }
  return out;
};

// ── Height / weight units ─────────────────────────────────────────────────

export const heightToRuler = (cm: number, unit: HeightUnit): number =>
  unit === "ft" ? Math.round(cm / 2.54) : Math.round(cm);

export const rulerToHeightCm = (v: number, unit: HeightUnit): number =>
  unit === "ft" ? ftInToCm(Math.floor(v / 12), v % 12) : v;

/** Stitch labels: `5′ 6″` / `175`. */
export const heightLabel = (v: number, unit: HeightUnit): string =>
  unit === "ft" ? `${Math.floor(v / 12)}′ ${v % 12}″` : `${v}`;

export const heightBig = (cm: number, unit: HeightUnit): string => {
  if (unit === "cm") return `${Math.round(cm)}`;
  const { ft, inch } = cmToFtIn(cm);
  return `${ft}′ ${inch}″`;
};

export const weightToRuler = (kg: number, unit: WeightUnit): number =>
  unit === "lb" ? Math.round(kg * LB_PER_KG) : Math.round(kg);

export const rulerToWeightKg = (v: number, unit: WeightUnit): number =>
  unit === "lb" ? Math.round((v / LB_PER_KG) * 100) / 100 : v;

/** First-visit defaults by sex (Stitch s05e/s05f: 5′ 6″ and 158 lb for the female path). */
export const BODY_DEFAULTS: Record<SexId, { readonly heightCm: number; readonly weightKg: number }> = {
  female: { heightCm: ftInToCm(5, 6), weightKg: rulerToWeightKg(158, "lb") },
  male: { heightCm: ftInToCm(5, 10), weightKg: rulerToWeightKg(185, "lb") },
  prefer_not: { heightCm: ftInToCm(5, 8), weightKg: rulerToWeightKg(170, "lb") },
};

export const bodyDefaults = (sex: SexId | null) => BODY_DEFAULTS[sex ?? "prefer_not"];

// ── Wheel ────────────────────────────────────────────────────────────────

/** Wheel row tier by distance from the selected row: 0 centre pill, 1 near, 2 far. */
export const wheelTier = (row: number, selected: number): 0 | 1 | 2 => {
  const d = Math.abs(row - selected);
  return d === 0 ? 0 : d === 1 ? 1 : 2;
};

export const clampAge = (age: number): number => clamp(Math.round(age), AGE_MIN, AGE_MAX);

// ── Volt glances (eyes toward the moving control, -1..1) ──────────────────

/** Eyes toward the wheel / ruler below-right; x follows the direction of the last move. */
export const glance = (prev: number, next: number, axis: "x" | "y"): { x: number; y: number } => {
  const dir = next >= prev ? 1 : -1;
  return axis === "x" ? { x: 0.8 * dir, y: 1 } : { x: 0.6, y: dir > 0 ? 1 : -0.4 };
};

/** Focus taps: eyes toward the chip's column (index within a row of ~4). */
export const focusGlance = (index: number, count: number): { x: number; y: number } => ({
  x: count <= 1 ? 0 : -0.6 + (1.6 * index) / (count - 1),
  y: 1,
});

// ── Target / pace ────────────────────────────────────────────────────────

/** Delta pill on S06e: "−13 lb"; null when the goal equals today. */
export const targetDelta = (weightKg: number, goalKg: number, unit: WeightUnit): string | null => {
  const shown = weightToRuler(goalKg, unit) - weightToRuler(weightKg, unit);
  return shown === 0 ? null : weightDeltaBetween(weightKg, goalKg, unit);
};

/** Hold (recomp) pill: "±3 lb". */
export const holdBand = (weightKg: number, unit: WeightUnit): string =>
  `±${weightText(goalEngine.holdBandKg(weightKg), unit)}`;

/** Engine ETA per pace tile (S06f): "Feb 25", or null without a dated ETA. */
export const paceEtas = (a: GoalSource, today: string): Record<PaceId, string | null> => {
  const at = (pace: PaceId) => {
    const p = previewGoal(toGoalPreviewAnswers(a, { pace }), today);
    return timelineKind(p) === "eta" && p.band.expected ? shortDate(p.band.expected) : null;
  };
  return { steady: at("steady"), aggressive: at("aggressive") };
};

// ── Physique art ─────────────────────────────────────────────────────────

/** Genders with Stitch cut-out photos (s06g). Others fall back to icon tiles. */
export const PHYSIQUE_PHOTO_GENDERS: readonly ("female" | "male")[] = ["female"];

export type PhysiqueArt = { readonly kind: "photo"; readonly gender: "female" | "male" } | { readonly kind: "icon" };

/**
 * Per-tile art: photos by sex; `prefer_not` alternates F/M (mixed). A set is all photos or all
 * icons, so a missing gender never mixes a photo grid with icon tiles.
 */
export const physiqueArt = (sex: SexId | null, count: number): PhysiqueArt[] => {
  const mode = imageryModeForSex(sex);
  const genders = Array.from({ length: count }, (_, i) => cardGender(mode, i));
  const allPhotos = genders.every((g) => PHYSIQUE_PHOTO_GENDERS.includes(g));
  return genders.map((gender) => (allPhotos ? { kind: "photo", gender } : { kind: "icon" }));
};

/** R1: "1,460 kcal" → value + unit (Stitch s05s sets the unit smaller). */
export const splitUnit = (big: string): { value: string; unit: string | null } => {
  const m = /^(.*\d)\s+([a-z]+)$/i.exec(big);
  return m ? { value: m[1], unit: m[2] } : { value: big, unit: null };
};

// ── Focus areas ──────────────────────────────────────────────────────────

/** Tapped figure region (its muscle ids) → focus area; null when the region maps to none. */
export const areaForMuscles = (ids: readonly MuscleId[]): FocusAreaId | null => {
  for (const area of Object.keys(FOCUS_MUSCLES) as FocusAreaId[]) {
    if (ids.some((m) => FOCUS_MUSCLES[area].includes(m))) return area;
  }
  return null;
};

/** Areas only visible from behind flip the figure to its back side. */
export const figureSideFor = (last: FocusAreaId | null): "front" | "back" =>
  last === "glutes" || last === "back" ? "back" : "front";
