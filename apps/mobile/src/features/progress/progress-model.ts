/**
 * S55 Progress + S56 Compare view math (AMI-206). Pure (no RN) → `node --test`.
 * Every number comes from the user's own weigh-ins, photos and sessions; nothing is invented.
 */
import { KG_PER_LB, type LoadUnit } from "../workout/load-units";
import type { ComparePhoto } from "./compare-pair";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DAY_MS = 86_400_000;

export type WeighIn = { readonly kg: number; readonly loggedAt: number };

const pad = (n: number) => String(n).padStart(2, "0");

/** Device-local calendar date `YYYY-MM-DD` of an epoch ms (photos are dated where they were taken). */
export const localIso = (ms: number): string => {
  const d = new Date(ms);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

/** "Nov 4" in device-local time; `null` (unknown date) → `fallback`. */
export const chipDate = (ms: number | null, fallback: string): string => {
  if (ms === null || !Number.isFinite(ms)) return fallback;
  const d = new Date(ms);
  return `${MONTHS[d.getMonth()] ?? ""} ${d.getDate()}`;
};

const isoNoonUtc = (iso: string): number => new Date(`${iso}T12:00:00Z`).getTime();

/** Whole calendar days between two instants, by local date (11 pm → 1 am next day = 1). */
export const calendarDaysApart = (aMs: number, bMs: number): number =>
  Math.round(Math.abs(isoNoonUtc(localIso(aMs)) - isoNoonUtc(localIso(bMs))) / DAY_MS);

const toUnit = (kg: number, unit: LoadUnit): number => (unit === "kg" ? kg : kg / KG_PER_LB);

/** Shown weight: kg to 0.1, lb whole (same rule as the goal screen). */
export const weightNumber = (kg: number, unit: LoadUnit): string => {
  const v = toUnit(kg, unit);
  if (unit === "lb") return String(Math.round(v));
  const r = Math.round(v * 10) / 10;
  return Number.isInteger(r) ? String(r) : r.toFixed(1);
};

/** Signed change in the user's unit, 0.1 precision: "−2.6", "+0.4", "0". */
export const signedNumber = (kg: number, unit: LoadUnit): string => {
  const r = Math.round(toUnit(kg, unit) * 10) / 10;
  if (r === 0) return "0";
  const abs = Math.abs(r);
  return `${r < 0 ? "−" : "+"}${Number.isInteger(abs) ? abs : abs.toFixed(1)}`;
};

export type WeightTileView = {
  /** Latest weigh-in in the user's unit, `null` when none logged. */
  readonly value: string | null;
  readonly unit: LoadUnit;
  /** Latest − first, signed, `null` with fewer than two weigh-ins. */
  readonly delta: string | null;
  /** Oldest → newest, in the user's unit, for the sparkline (≥2 points or empty). */
  readonly series: readonly number[];
};

/** `entries` newest first (weight-store order). */
export const weightTile = (entries: readonly WeighIn[], unit: LoadUnit): WeightTileView => {
  const latest = entries[0];
  const first = entries[entries.length - 1];
  if (!latest || !first) return { value: null, unit, delta: null, series: [] };
  const series = entries.length >= 2 ? [...entries].reverse().map((e) => toUnit(e.kg, unit)) : [];
  return {
    value: weightNumber(latest.kg, unit),
    unit,
    delta: entries.length >= 2 ? signedNumber(latest.kg - first.kg, unit) : null,
    series,
  };
};

/** Weigh-in closest to `atMs`, within `windowDays`; `null` when none is close enough. */
export const nearestWeighIn = (
  entries: readonly WeighIn[],
  atMs: number,
  windowDays = 14,
): WeighIn | null => {
  let best: WeighIn | null = null;
  for (const e of entries) {
    const gap = Math.abs(e.loggedAt - atMs);
    if (gap > windowDays * DAY_MS) continue;
    if (!best || gap < Math.abs(best.loggedAt - atMs)) best = e;
  }
  return best;
};

export type CompareFacts = {
  readonly days: number | null;
  /** Signed kg change between the two photos (current − baseline). */
  readonly weightDeltaKg: number | null;
  /** Local dates to count sessions between, `null` when a date is unknown. */
  readonly range: { readonly from: string; readonly to: string } | null;
};

/**
 * Facts for the S56 chips. Baseline with an unknown date (onboarding selfie) is matched to the
 * first weigh-in on record, which is logged in the same onboarding. Needs two different weigh-ins.
 */
export const compareFacts = (
  baseline: ComparePhoto | null,
  current: ComparePhoto | null,
  entries: readonly WeighIn[],
): CompareFacts => {
  if (!baseline || !current || current.takenAt === null) return { days: null, weightDeltaKg: null, range: null };
  const known = baseline.takenAt !== null;
  const days = known ? calendarDaysApart(baseline.takenAt!, current.takenAt) : null;
  const now = nearestWeighIn(entries, current.takenAt);
  const then = known ? nearestWeighIn(entries, baseline.takenAt!) : (entries[entries.length - 1] ?? null);
  const weightDeltaKg =
    now && then && now !== then && now.loggedAt > then.loggedAt ? Math.round((now.kg - then.kg) * 100) / 100 : null;
  const [a, b] = known ? [baseline.takenAt!, current.takenAt].sort((x, y) => x - y) : [0, 0];
  return { days, weightDeltaKg, range: known ? { from: localIso(a!), to: localIso(b!) } : null };
};

/** Month anchors (`YYYY-MM-01`) covering `from..to`; `null` when more than `max` months. */
export const monthAnchors = (from: string, to: string, max = 6): string[] | null => {
  const out: string[] = [];
  let y = Number(from.slice(0, 4));
  let m = Number(from.slice(5, 7));
  const endKey = to.slice(0, 7);
  for (;;) {
    const key = `${y}-${pad(m)}`;
    out.push(`${key}-01`);
    if (key >= endKey) break;
    if (out.length > max) return null;
    m += 1;
    if (m > 12) {
      m = 1;
      y += 1;
    }
  }
  return out.length > max ? null : out;
};

/** Completed sessions on days `from..to` inclusive. */
export const sessionsInRange = (
  days: readonly { readonly date: string; readonly sessions: number }[],
  from: string,
  to: string,
): number => days.reduce((n, d) => (d.date >= from && d.date <= to ? n + d.sessions : n), 0);

/**
 * r5 Progress hero ("Am I changing?"). `empty` = no weigh-in, `single` = one (shows the weight),
 * `change` = two or more (shows latest − first). `scaled` is the number × `scale` as a whole
 * number, so the hero can count up in tenths (kg) or whole pounds without float drift.
 */
export type WeightHeroView =
  | { readonly kind: "empty"; readonly unit: LoadUnit }
  | { readonly kind: "single"; readonly unit: LoadUnit; readonly scaled: number; readonly scale: 1 | 10 }
  | {
      readonly kind: "change";
      readonly unit: LoadUnit;
      readonly scaled: number;
      readonly scale: 1 | 10;
      readonly sign: "−" | "+" | "";
      /** Latest weigh-in, for the line under the number. */
      readonly now: string;
      /** Oldest → newest, in the user's unit. */
      readonly series: readonly number[];
    };

export const weightHero = (entries: readonly WeighIn[], unit: LoadUnit): WeightHeroView => {
  const latest = entries[0];
  const first = entries[entries.length - 1];
  const scale: 1 | 10 = unit === "lb" ? 1 : 10;
  if (!latest || !first || !Number.isFinite(latest.kg)) return { kind: "empty", unit };
  if (entries.length < 2) return { kind: "single", unit, scaled: Math.round(toUnit(latest.kg, unit) * scale), scale };
  const delta = Math.round(toUnit(latest.kg - first.kg, unit) * scale);
  return {
    kind: "change",
    unit,
    scaled: Math.abs(delta),
    scale,
    sign: delta < 0 ? "−" : delta > 0 ? "+" : "",
    now: weightNumber(latest.kg, unit),
    series: [...entries].reverse().map((e) => toUnit(e.kg, unit)),
  };
};

/** `784` at scale 10 → `78.4`; `780` → `78`; scale 1 → the whole number. */
export const scaledText = (scaled: number, scale: 1 | 10): string => {
  const n = Number.isFinite(scaled) ? Math.round(scaled) : 0;
  if (scale === 1) return String(n);
  return n % 10 === 0 ? String(n / 10) : (n / 10).toFixed(1);
};

/** Points for a trend polyline in a `width × height` box (2 pt inset). Fewer than 2 values = none. */
export const trendPoints = (values: readonly number[], width: number, height: number, inset = 2): string => {
  const clean = values.filter((v) => Number.isFinite(v));
  if (clean.length < 2 || width <= inset * 2 || height <= inset * 2) return "";
  const min = Math.min(...clean);
  const span = Math.max(...clean) - min || 1;
  const step = (width - inset * 2) / (clean.length - 1);
  const r1 = (n: number) => Math.round(n * 10) / 10;
  return clean
    .map((v, i) => `${r1(inset + i * step)},${r1(inset + (1 - (v - min) / span) * (height - inset * 2))}`)
    .join(" ");
};
