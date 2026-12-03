import { kcalStatus } from "@/lib/accountability";

/** Pure view model for the S50 Fuel screen (no React Native imports, unit-tested). */

export const GLASS_ML = 250;
/** Long-press on the water row adds two glasses. */
export const GLASS_LONG_ML = 500;
const MAX_PIPS = 16;

export type HeroView = {
  /** Number in the hero: kcal left, or kcal over target. */
  readonly value: number;
  readonly over: boolean;
  /** Ring fill 0..100 (clamped; over target = full ring). */
  readonly ring: number;
  /** Text inside the ring (real %, can pass 100). */
  readonly ringLabel: string;
  /** `of 2,800`, or null before targets load. */
  readonly sub: string | null;
};

const fmt = (n: number) => Math.round(n).toLocaleString("en-US");

/** Hero numbers from logged kcal and the day target (target 0 = targets not loaded / no plan). */
export const heroView = (loggedKcal: number, target: number): HeroView => {
  const safeTarget = Math.max(0, target || 0);
  if (safeTarget === 0) {
    return { value: Math.max(0, Math.round(loggedKcal)), over: false, ring: 0, ringLabel: "0%", sub: null };
  }
  const s = kcalStatus(Math.max(0, loggedKcal), safeTarget);
  return {
    value: s.over ? s.overBy : s.left,
    over: s.over,
    ring: Math.min(100, Math.max(0, s.pct)),
    ringLabel: `${s.pct}%`,
    sub: `of ${fmt(safeTarget)}`,
  };
};

/** Hero title: `1,180 kcal`, `+240 kcal` when over. */
export const heroTitle = (value: number, over: boolean): string => `${over ? "+" : ""}${fmt(value)} kcal`;

export type WaterView = { readonly total: number; readonly done: number; readonly label: string };

const litres = (ml: number) => `${Math.round(Math.max(0, ml) / 10) / 100}`;

/** Water row: one pip per 250 ml glass (2.75 L = 11), filled pips never pass the total. */
export const waterView = (loggedMl: number, targetMl: number): WaterView => {
  const total = Math.min(MAX_PIPS, Math.max(1, Math.round(Math.max(0, targetMl) / GLASS_ML)));
  const done = Math.min(total, Math.max(0, Math.floor(loggedMl / GLASS_ML)));
  return { total, done, label: `${litres(loggedMl)} / ${litres(targetMl)} L` };
};

type PlanMealLike = { readonly status: string };

/** `n/m` chip: logged or skipped over all planned meals. Null = no plan (rail shows `Plan my meals`). */
export const planCount = (
  meals: readonly PlanMealLike[] | null | undefined,
): { readonly done: number; readonly total: number } | null =>
  meals ? { done: meals.filter((m) => m.status !== "planned").length, total: meals.length } : null;

/** Rail card corner: lime `Log` pill (open), check (logged), nothing (skipped). */
export const railBadge = (status: string): "log" | "check" | "none" =>
  status === "planned" ? "log" : status === "logged" ? "check" : "none";

/** Count-up / ring fill play once per calendar day: true when `lastDay` is not today. */
export const shouldAnimateToday = (lastDay: string, now: Date = new Date()): boolean =>
  lastDay !== now.toDateString();

export type ScanMode = "camera" | "gallery" | "describe";

/** Where a scan tap goes: the scan route for Pro, the Pro sheet for everyone else (AMI-224). */
export const scanEntry = (
  mode: ScanMode,
  pro: boolean,
): `/(tabs)/meal-snap?mode=${ScanMode}` | "pro-sheet" => (pro ? `/(tabs)/meal-snap?mode=${mode}` : "pro-sheet");

/** Hero tag and unit line. No target = the number is what was eaten, and the line says why. */
export const heroLabels = (hero: HeroView): { readonly tag: string; readonly line: string; readonly spoken: string } => {
  const n = fmt(hero.value);
  if (hero.sub === null) {
    return { tag: "Eaten today", line: "kcal · no target yet", spoken: `${n} kilocalories eaten today. No calorie target yet` };
  }
  return hero.over
    ? { tag: "Over today", line: `kcal over · ${hero.sub}`, spoken: `${n} kilocalories over today's target` }
    : { tag: "Left today", line: `kcal left · ${hero.sub}`, spoken: `${n} kilocalories left today, ${hero.sub}` };
};

/** Macro ring: grams eaten, the line under it, and the ring fill. No target = empty ring + `g eaten`. */
export const macroRing = (
  logged: number,
  target: number | null,
): { readonly value: number; readonly target: number; readonly line: string } => {
  const value = Math.max(0, Math.round(Number.isFinite(logged) ? logged : 0));
  const t = Math.max(0, Math.round(target ?? 0));
  return { value, target: t, line: t > 0 ? `of ${fmt(t)} g` : "g eaten" };
};

/** Water row label: `0.5 of 2.75 L`. */
export const waterLine = (loggedMl: number, targetMl: number): string => `${litres(loggedMl)} of ${litres(targetMl)} L`;

/** Plan rail card width so the next card shows about 40% at the right edge (L-7). */
export const railCardWidth = (screenWidth: number, margin = 20, gap = 12): number => {
  const w = Number.isFinite(screenWidth) && screenWidth > 0 ? screenWidth : 390;
  return Math.max(132, Math.floor((w - margin - gap * 2) / 2.4));
};
