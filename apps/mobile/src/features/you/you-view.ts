/**
 * s70 / s71 view model (AMI-213). Pure: profile, prefs, plan, credits in; display strings out.
 * Stored values stay metric; `units` only changes what the user sees (see `profile-format.ts`).
 */
import { profileCopy as c } from "../../content/profile";

import {
  formatHeight,
  formatWeight,
  paceLabel,
  sexLabel,
  type PrefsSource,
  type ProfileSource,
  type Units,
} from "./profile-format";

/** Profile card chips (s70): sex · age · height · weight, skipping anything not set. */
export const bodyChips = (p: ProfileSource | null, units: Units): string[] => {
  const out: string[] = [];
  if (p?.sex) out.push(sexLabel(p.sex));
  if (p?.ageYears && p.ageYears > 0) out.push(String(p.ageYears));
  if (p?.heightCm && p.heightCm > 0) out.push(formatHeight(p.heightCm, units));
  if (p?.weightKg && p.weightKg > 0) out.push(formatWeight(p.weightKg, units));
  return out;
};

/** "79.6 kg" → { value: "79.6", unit: "kg" }; `5'11"` and words keep no unit. */
export const splitUnit = (text: string): { value: string; unit: string | null } => {
  const m = text.match(/^(\d+(?:\.\d+)?) (kg|lb|cm)$/);
  return m ? { value: m[1] ?? text, unit: m[2] ?? null } : { value: text, unit: null };
};

/** Pace pips under the s71 tile: steady 2 of 3, aggressive 3 of 3, unset 0. */
export const pacePips = (pace: string | null | undefined): number =>
  pace === "aggressive" ? 3 : pace === "steady" ? 2 : 0;

export type DetailTileId = keyof typeof c.details.tiles;

export type DetailTile = {
  readonly id: DetailTileId;
  readonly label: string;
  readonly value: string;
  readonly unit: string | null;
  readonly empty: boolean;
  /** Lime value (goal). */
  readonly accent: boolean;
  /** Pace only. */
  readonly pips: number | null;
};

/** s71 grid: six value tiles in Stitch order. */
export const detailTiles = (p: ProfileSource | null, units: Units): DetailTile[] => {
  const tile = (id: DetailTileId, raw: string, extra: Partial<DetailTile> = {}): DetailTile => {
    const { value, unit } = splitUnit(raw);
    return { id, label: c.details.tiles[id], value, unit, empty: raw === c.notSet, accent: false, pips: null, ...extra };
  };
  return [
    tile("sex", sexLabel(p?.sex)),
    tile("ageYears", p?.ageYears ? String(p.ageYears) : c.notSet),
    tile("heightCm", formatHeight(p?.heightCm, units)),
    tile("weightKg", formatWeight(p?.weightKg, units)),
    tile("goalWeightKg", formatWeight(p?.goalWeightKg, units), { accent: (p?.goalWeightKg ?? 0) > 0 }),
    tile("pace", paceLabel(p?.pace), { pips: pacePips(p?.pace) }),
  ];
};

/** About-your-days tile text: the user's note, or a short prompt. */
export const aboutText = (q: PrefsSource | null): { text: string; empty: boolean } => {
  const note = q?.lifestyleNotes?.trim();
  return note ? { text: note, empty: false } : { text: c.details.aboutEmpty, empty: true };
};

type PlanLike = {
  readonly summary: { readonly kcalTarget: number };
  readonly days: readonly { readonly date?: string; readonly workout: { readonly title: string } | null }[];
} | null;

/** s70 plan row: today's workout (else the next one, else the first) · kcal target. */
export const planLine = (plan: PlanLike, today: string): string => {
  if (!plan) return c.you.noPlan;
  const withWorkout = plan.days.filter((d) => d.workout);
  const pick =
    withWorkout.find((d) => d.date === today) ??
    withWorkout.find((d) => (d.date ?? "") > today) ??
    withWorkout[0];
  const kcal = Math.round(plan.summary.kcalTarget).toLocaleString("en-US");
  return pick?.workout ? c.you.planLine(pick.workout.title, kcal) : `${kcal} kcal`;
};

/** Training row chip: "4 days" (unique Mon..Sun), or null when unset. */
export const trainingChip = (q: PrefsSource | null): string | null => {
  const n = new Set((q?.trainDays ?? []).filter((d) => d >= 1 && d <= 7)).size;
  return n > 0 ? c.you.trainDays(n) : null;
};

/** Food row chip: first diet label ("High protein"), or null when unset. */
export const foodChip = (q: PrefsSource | null): string | null => {
  const id = q?.dietTags?.[0];
  return id ? (c.diet[id] ?? null) : null;
};

/** Subscription row chip from the entitlement status; null while `/v1/me` has not answered. */
export const subscriptionChip = (status: string | null | undefined): string | null =>
  status ? (c.subChip[status] ?? null) : null;

type CreditsLike = {
  readonly remaining: number;
  readonly resetsAt: string;
} | null;

export type CreditsView = {
  readonly pct: number;
  /** Number inside the ring; "—" before the first load. */
  readonly value: string;
  readonly sub: string;
  readonly exhausted: boolean;
};

const shortDate = (iso: string): string | null => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
};

/** s70 credits ring tile. `pool` comes from `creditsPool` (plan cap). */
export const creditsView = (credits: CreditsLike, pool: number): CreditsView => {
  if (!credits) return { pct: 0, value: "—", sub: c.you.creditsUnknown, exhausted: false };
  const left = Math.max(0, Math.floor(credits.remaining));
  const date = shortDate(credits.resetsAt);
  return {
    pct: pool > 0 ? Math.min(100, Math.round((left / pool) * 100)) : 0,
    value: String(left),
    sub: date ? c.you.resets(date) : c.you.creditsUnknown,
    exhausted: left <= 0,
  };
};

const PRO_STATUSES = new Set(["trial", "active", "grace"]);

/** What a tap on the AI tile does. */
export type AiTileAction = "costs" | "refresh" | "limit" | "pro" | "activating";

/**
 * You → AI tile (spec r6-discoverability §4), five states. `ring` is null for a free or
 * activating account: no ring, no number, no reset date, ever.
 */
export type AiTileView = {
  readonly title: string;
  readonly line: string;
  readonly danger: boolean;
  /** Ring fill 0..100 and the number inside it (null before the first load). */
  readonly ring: { readonly pct: number; readonly value: string | null } | null;
  /** Trailing lilac tag (`Pro`) on the free tile. */
  readonly tag: string | null;
  readonly action: AiTileAction;
};

export const aiTileView = (input: {
  /** `useIsPro()`: server, cached server, or an in-session purchase. */
  readonly isPro: boolean;
  /** `/v1/me` entitlement status (fresh or cached); null while unknown. */
  readonly serverStatus: string | null | undefined;
  readonly credits: CreditsLike;
  readonly pool: number;
}): AiTileView => {
  if (!input.isPro) {
    return { title: c.you.aiCoach, line: c.you.partOfPro, danger: false, ring: null, tag: "Pro", action: "pro" };
  }
  // The phone holds a receipt but the server answered and does not agree yet (late webhook).
  if (input.serverStatus != null && !PRO_STATUSES.has(input.serverStatus)) {
    return { title: c.you.aiCoach, line: c.you.activating, danger: false, ring: null, tag: null, action: "activating" };
  }
  if (!input.credits) {
    return { title: c.you.credits, line: c.you.creditsUnknown, danger: false, ring: { pct: 0, value: null }, tag: null, action: "refresh" };
  }
  const left = Math.max(0, Math.floor(input.credits.remaining));
  const date = shortDate(input.credits.resetsAt);
  if (left <= 0) {
    return { title: c.you.credits, line: c.you.creditsUsedUp(date), danger: true, ring: { pct: 0, value: null }, tag: null, action: "limit" };
  }
  return {
    title: c.you.credits,
    line: c.you.creditsLeft(left, date),
    danger: false,
    ring: { pct: input.pool > 0 ? Math.min(100, Math.round((left / input.pool) * 100)) : 0, value: String(left) },
    tag: null,
    action: "costs",
  };
};

export type CreditCostRow = { readonly label: string; readonly cost: number };

/** `What a credit buys` rows from the API cost map, in copy order; unknown keys are skipped. */
export const creditCostRows = (costs: Readonly<Record<string, number>> | null | undefined): CreditCostRow[] => {
  const seen = new Set<string>();
  const out: CreditCostRow[] = [];
  for (const [key, label] of c.you.creditsSheet.rows) {
    const cost = costs?.[key];
    if (typeof cost !== "number" || !Number.isFinite(cost) || cost <= 0 || seen.has(label)) continue;
    seen.add(label);
    out.push({ label, cost });
  }
  return out;
};

/** Sheet's one line: the monthly grant when the API reports one, else only the reset rule. */
export const creditsMonthlyLine = (granted: number | null | undefined): string =>
  typeof granted === "number" && granted > 0 ? c.you.creditsSheet.monthly(Math.floor(granted)) : c.you.creditsSheet.resetOnly;
