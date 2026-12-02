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
