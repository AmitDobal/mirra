/**
 * Today copy and numbers (spec r5-revamp §8, §9). Pure, no React Native imports.
 * One format per fact: `3 sets of 8 to 12`, `20 kg`, `4 day streak`.
 */

const plural = (n: number, one: string, many = `${one}s`): string => (n === 1 ? one : many);

/** `8-12`, `8–12`, `8 to 12` → `8 to 12`; anything else is trimmed and kept. */
export const repsText = (reps: string | null | undefined): string => {
  const raw = (reps ?? "").trim();
  if (!raw) return "";
  const range = raw.match(/^(\d+)\s*(?:-|–|—|to)\s*(\d+)$/i);
  return range ? `${range[1]} to ${range[2]}` : raw;
};

/** Plain words for the gym shorthand `3×8–12` (copy rule C-4). */
export const setsLine = (sets: number, reps: string | null | undefined): string => {
  const n = Number.isFinite(sets) && sets > 0 ? Math.round(sets) : 0;
  const r = repsText(reps);
  if (!n) return r ? `${r} reps` : "";
  return r ? `${n} ${plural(n, "set")} of ${r}` : `${n} ${plural(n, "set")}`;
};

/** `20 kg`, `22.5 kg`; null when there is no planned load (the row then shows no load). */
export const loadText = (kg: number | null | undefined): string | null => {
  if (typeof kg !== "number" || !Number.isFinite(kg) || kg <= 0) return null;
  return `${Math.round(kg * 10) / 10} kg`;
};

export type StreakLike = { readonly current: number; readonly fire: "lit" | "at_risk" | "cold" };

export type StreakRow = { readonly title: string; readonly sub: string; readonly lit: boolean };

/**
 * The one streak row (header chips moved here, audit T-03). Never a lone `0`: a cold
 * streak shows the action that starts one.
 */
export const streakRow = (streak: StreakLike | null, rankLabel: string | null): StreakRow | null => {
  if (!streak) return null;
  const days = Number.isFinite(streak.current) && streak.current > 0 ? Math.round(streak.current) : 0;
  if (streak.fire === "cold" || days === 0) {
    return { title: "Start your streak", sub: "Train or check in today", lit: false };
  }
  const title = `${days} day streak`;
  if (streak.fire === "at_risk") return { title, sub: "Check in today to keep it", lit: false };
  return { title, sub: rankLabel ? `Rank: ${rankLabel}` : "Kept today", lit: true };
};

/** Width of a routine card so the rail shows two cards and 40% of the third (rule L-7). */
export const railCardWidth = (windowWidth: number, margin = 20, gap = 12): number => {
  const w = Number.isFinite(windowWidth) && windowWidth > 0 ? windowWidth : 375;
  return Math.max(104, Math.floor((w - margin - gap * 2) / 2.4));
};
