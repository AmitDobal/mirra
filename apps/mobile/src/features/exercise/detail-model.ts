/**
 * Pure view model for the S62 exercise detail (AMI-208): how-to step text, prescription
 * strip, anatomy % legend and the tier row. No React Native imports (node tests).
 */
import { EXERCISE_DETAIL as T } from "../../content/exercise-detail";
import type { ExerciseStrength } from "../../lib/api/strength-exercise";
import { MUSCLE_LABEL } from "../anatomy/muscle-ids";
import { labelOfStep, MAX_STEP } from "../strength-ui/tier-meta";
import { musclesForLabel } from "./body-map/catalog-muscles";
import type { ResolvedMuscles } from "./exercise-muscles";
import { nextCopy, placeOf, progressPct } from "./tier-format";

/** P8: no step card over 6 words. */
export const MAX_STEP_WORDS = 6;
export const MAX_HOW_TO = 3;
export const MAX_LEGEND = 3;

type Step = { readonly title: string; readonly body: string };

/** Step titles that name a slot rather than an action ("Key cue" from library rows). */
const LABEL_TITLES = new Set(["key cue"]);
/** Words a trimmed phrase must not end on ("Lower the bar to"). */
const DANGLING = new Set(["a", "an", "and", "at", "by", "for", "from", "in", "into", "of", "on", "or", "the", "to", "until", "with", "your"]);

const words = (s: string): string[] => s.split(/\s+/).filter(Boolean);
const tidy = (s: string): string => s.replace(/\s+/g, " ").replace(/^[\s,;:.]+|[\s,;:.]+$/g, "");

/** First clause of a sentence: stops at . ; : ( — and ", " (not the en dash in "2–3"). */
export const firstClause = (body: string): string => tidy(body.split(/[.;:(—]|,\s|\s-\s/)[0] ?? "");

/** "Setup & Eye Alignment" → "Setup & eye alignment"; all-caps words ("DB") stay. */
export const sentenceCase = (s: string): string =>
  words(s)
    .map((w, i) => (i === 0 || (w.length > 1 && w === w.toUpperCase()) ? w : w.toLowerCase()))
    .join(" ");

/** First `max` words, minus dangling connectors at the end. */
export const trimWords = (s: string, max = MAX_STEP_WORDS): string => {
  const w = words(tidy(s)).slice(0, max);
  while (w.length > 1 && DANGLING.has(w[w.length - 1]!.toLowerCase())) w.pop();
  return tidy(w.join(" "));
};

/** Words a long clause can be cut before ("Lower under control | until the elbows…"). */
const BOUNDARY = new Set(["after", "along", "and", "as", "before", "from", "into", "keeping", "so", "then", "to", "toward", "towards", "until", "while", "with", "without"]);

/** Long clause cut before its last connective inside the first 6 words (≥2 words kept). */
export const cutAtBoundary = (clause: string): string | null => {
  const w = words(clause);
  for (let i = Math.min(MAX_STEP_WORDS, w.length - 1); i >= 2; i--) {
    if (BOUNDARY.has(w[i]!.toLowerCase())) return tidy(w.slice(0, i).join(" "));
  }
  return null;
};

/**
 * One how-to card line (≤6 words), from the catalog step: the body's first clause when short,
 * else that clause cut at a connective, else the step title, else the clause trimmed.
 */
export const shortStep = ({ title, body }: Step): string => {
  const clause = firstClause(body);
  const n = words(clause).length;
  if (n >= 2 && n <= MAX_STEP_WORDS) return clause;
  const cut = n > MAX_STEP_WORDS ? cutAtBoundary(clause) : null;
  if (cut) return cut;
  const t = tidy(title);
  if (t && !LABEL_TITLES.has(t.toLowerCase()) && words(t).length <= MAX_STEP_WORDS) return sentenceCase(t);
  return trimWords(clause || t);
};

/** Three cards: setup, the working phase and the finish (first, second-to-last, last). */
export const howToSteps = (steps: readonly Step[]): string[] => {
  const n = steps.length;
  const picks = n <= MAX_HOW_TO ? steps : [steps[0]!, steps[n - 2]!, steps[n - 1]!];
  const out: string[] = [];
  for (const s of picks) {
    const line = shortStep(s);
    if (line && !out.some((o) => o.toLowerCase() === line.toLowerCase())) out.push(line);
  }
  return out;
};

export type Metric = { readonly value: string; readonly label: string };

type PrescriptionInput = {
  readonly sets: number;
  readonly reps: string;
  /** Plan target load (in-session lift). */
  readonly targetKg: number | null | undefined;
  /** The user's best set on this lift (strength API), used when there is no target. */
  readonly bestKg: number | null | undefined;
  readonly restSec: number;
  readonly unit: "kg" | "lb";
  readonly bodyweight: boolean;
};

const KG_PER_LB = 0.45359237;
const toUnit = (kg: number, unit: "kg" | "lb"): string =>
  String(Math.round(unit === "kg" ? kg : kg / KG_PER_LB));

/**
 * Strip: sets · reps · load · rest. Load = plan target, else best set, else BW. A value we
 * do not have gets no column (copy rule C-6: never a lone dash), so the strip has 2 to 4 numbers.
 */
export const prescription = (p: PrescriptionInput): readonly Metric[] => {
  const unit = p.unit.toUpperCase();
  const load: Metric | null =
    p.targetKg && p.targetKg > 0
      ? { value: toUnit(p.targetKg, p.unit), label: unit }
      : p.bestKg && p.bestKg > 0
        ? { value: toUnit(p.bestKg, p.unit), label: `${T.best} ${unit}` }
        : p.bodyweight
          ? { value: T.bodyweight, label: T.load }
          : null;
  const reps = p.reps.trim();
  return [
    { value: String(Math.max(0, p.sets)), label: T.sets },
    ...(reps ? [{ value: reps, label: T.reps }] : []),
    ...(load ? [load] : []),
    { value: `${Math.max(0, Math.round(p.restSec))}s`, label: T.rest },
  ];
};

export type LegendItem = { readonly label: string; readonly pct: number; readonly role: "primary" | "secondary" };

/** "Chest 70%" chips: highest share first, one per muscle label, max 3. */
export const anatomyLegend = (m: ResolvedMuscles): LegendItem[] => {
  const primaryLabels = new Set(m.focus.filter((f) => f.role === "primary").map((f) => MUSCLE_LABEL[f.id]));
  const out: LegendItem[] = [];
  m.bars.forEach((bar, i) => {
    const label =
      m.source === "catalog" ? (musclesForLabel(bar.name)[0] ? MUSCLE_LABEL[musclesForLabel(bar.name)[0]!] : null) : bar.name;
    if (!label || !(bar.pct > 0) || out.some((o) => o.label === label)) return;
    const primary = m.source === "catalog" ? i === 0 : primaryLabels.has(label);
    out.push({ label, pct: Math.round(bar.pct), role: primary ? "primary" : "secondary" });
  });
  return out.slice(0, MAX_LEGEND);
};

export type StrengthView =
  | { readonly status: "loading" }
  | { readonly status: "none" }
  | { readonly status: "error" }
  | { readonly status: "ready"; readonly data: ExerciseStrength };

export type TierRow =
  | { readonly kind: "loading" }
  | { readonly kind: "hidden" }
  | {
      readonly kind: "unranked";
      readonly label: string;
      readonly info: string;
    }
  | {
      readonly kind: "ranked";
      readonly label: string;
      readonly place: ReturnType<typeof placeOf>;
      readonly toNext: string;
      readonly pct: number;
      readonly info: string | null;
    };

/** S62 tier row. Failed fetch hides it (offline is not "unranked"). */
export const tierRow = (s: StrengthView): TierRow => {
  if (s.status === "loading") return { kind: "loading" };
  if (s.status === "error") return { kind: "hidden" };
  if (s.status === "none" || !s.data.ranked) return { kind: "unranked", label: T.unranked, info: T.unrankedInfo };
  const st = s.data.standing;
  if (!st) return { kind: "unranked", label: T.logToRank, info: T.noSetInfo };
  const top = st.progressToNext == null || st.step >= MAX_STEP;
  return {
    kind: "ranked",
    label: st.label,
    place: placeOf(st),
    toNext: top ? T.topTier : `→ ${labelOfStep(st.step + 1)}`,
    pct: progressPct(st),
    info: s.data.next ? nextCopy(s.data.next) : null,
  };
};
