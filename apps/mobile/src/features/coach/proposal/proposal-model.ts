import type { planChatCopy } from "@/content/plan-chat";
import type { CoachReviseChange, ExerciseSnap, ReviseItem } from "@/lib/api/coach-revise";

/**
 * Pure view model for the s65 proposal card (no RN imports, so `node --test` can load it).
 * Every diff kind uses one grammar: a before → after pair of mini number cards, or a
 * `− item` chip for something removed.
 */

export type ProposalLabels = typeof planChatCopy;

export type ProposalArea = "workout" | "meal" | "schedule" | "prefs";

/** One mini card: big value (number when it can be), small unit, optional caption. */
export type MiniValue = {
  readonly value: string;
  readonly unit: string | null;
  readonly caption: string | null;
  /** True when `value` is a number / day ("45", "3×10", "Thu"): drawn large. */
  readonly big: boolean;
};

/** before null = something added (lime card only). */
export type DiffPair = {
  readonly key: string;
  readonly label: string | null;
  readonly before: MiniValue | null;
  readonly after: MiniValue;
  /** Full sentence for screen readers. */
  readonly a11y: string;
};

export type RemovedChip = { readonly key: string; readonly label: string };

export type ProposalGroup = {
  readonly area: ProposalArea;
  readonly title: string;
  /** Workout day(s) under the caps header ("Thu · Push day"). */
  readonly subtitle: string | null;
  readonly pairs: readonly DiffPair[];
  readonly removed: readonly RemovedChip[];
};

const AREA_ORDER: readonly ProposalArea[] = ["workout", "meal", "schedule", "prefs"];
const BIG_VALUE = /^[\d.,×x+\-–/ ]{1,7}$|^[A-Z][a-z]{1,2}$/;
const REMOVE_PREFS = new Set(["avoid", "equipment_remove"]);

const mini = (value: string, unit: string | null = null, caption: string | null = null): MiniValue => ({
  value,
  unit,
  caption,
  big: BIG_VALUE.test(value.trim()),
});

const say = (m: MiniValue): string => [m.caption, m.value, m.unit].filter(Boolean).join(" ");

const pair = (key: string, label: string | null, before: MiniValue | null, after: MiniValue): DiffPair => {
  const head = label ? `${label}: ` : "";
  return {
    key,
    label,
    before,
    after,
    a11y: before ? `${head}${say(before)} to ${say(after)}` : `${head}add ${say(after)}`,
  };
};

const scheme = (e: ExerciseSnap): string => `${e.sets}×${e.reps}`;
const kcal = (n: number): string => String(Math.round(n));

export const areaOfItem = (item: ReviseItem): ProposalArea => {
  switch (item.kind) {
    case "meal_swap":
    case "meal_add":
    case "meal_remove":
    case "meals_per_day":
      return "meal";
    case "schedule_day_move":
      return "schedule";
    case "pref":
      return "prefs";
    default:
      return "workout";
  }
};

type Part = { readonly pairs: readonly DiffPair[]; readonly removed: readonly RemovedChip[] };
const NONE: Part = { pairs: [], removed: [] };
const only = (p: DiffPair): Part => ({ pairs: [p], removed: [] });
const gone = (key: string, label: string): Part => ({ pairs: [], removed: [{ key, label }] });

/** One typed v2 item → its pair and / or removed chips. */
export const partOfItem = (item: ReviseItem, l: ProposalLabels): Part => {
  const { unit } = l;
  const key = item.id;
  switch (item.kind) {
    case "meal_swap":
      return only(
        pair(
          key,
          l.slot[item.slot],
          mini(kcal(item.before.kcal), unit.kcal, item.before.name),
          mini(kcal(item.after.kcal), unit.kcal, item.after.name),
        ),
      );
    case "meal_add":
      return only(pair(key, l.slot[item.slot], null, mini(kcal(item.after.kcal), unit.kcal, item.after.name)));
    case "meal_remove":
      return gone(key, `${l.slot[item.slot]} · ${item.before.name}`);
    case "exercise_swap":
      return only(
        pair(key, null, mini(item.before.name, null, scheme(item.before)), mini(item.after.name, null, scheme(item.after))),
      );
    case "exercise_add":
      return only(pair(key, null, null, mini(item.after.name, null, scheme(item.after))));
    case "exercise_remove":
      return gone(key, item.before.name);
    case "session_minutes":
      return {
        pairs: [pair(key, null, mini(String(item.before), unit.min), mini(String(item.after), unit.min))],
        removed: item.droppedExercises.map((name, i) => ({ key: `${key}:drop:${i}`, label: name })),
      };
    case "meals_per_day":
      return only(
        pair(key, null, mini(String(item.before), unit.meals(item.before)), mini(String(item.after), unit.meals(item.after))),
      );
    case "schedule_day_move":
      return only(pair(key, null, mini(item.fromLabel, null, item.title), mini(item.toLabel, null, item.title)));
    case "pref":
      if (item.items.length === 0) return NONE;
      if (REMOVE_PREFS.has(item.op)) {
        return { pairs: [], removed: item.items.map((name, i) => ({ key: `${key}:${i}`, label: name })) };
      }
      return only(pair(key, item.label, null, mini(item.items.join(", "), null, item.label)));
  }
};

const workoutSubtitle = (items: readonly ReviseItem[]): string | null => {
  const days = [...new Set(items.flatMap((i) => ("dayLabel" in i && i.dayLabel ? [i.dayLabel] : [])))];
  return days.length > 0 ? days.join(" / ") : null;
};

const group = (
  area: ProposalArea,
  parts: readonly Part[],
  l: ProposalLabels,
  subtitle: string | null,
): readonly ProposalGroup[] => {
  const pairs = parts.flatMap((p) => p.pairs);
  const removed = parts.flatMap((p) => p.removed);
  return pairs.length + removed.length > 0 ? [{ area, title: l.sections[area], subtitle, pairs, removed }] : [];
};

/** Group v2 `items` in s65 order: WORKOUT, MEAL, SCHEDULE, PREFERENCES. */
export const groupsFromItems = (items: readonly ReviseItem[], l: ProposalLabels): readonly ProposalGroup[] =>
  AREA_ORDER.flatMap((area) => {
    const inArea = items.filter((i) => areaOfItem(i) === area);
    const subtitle = area === "workout" ? workoutSubtitle(inArea) : null;
    return group(area, inArea.map((i) => partOfItem(i, l)), l, subtitle);
  });

// ── Legacy `changes[]` (pre-v2 API): string before/after. ───────────────────────────

const LEGACY_MEAL_KINDS = new Set(["cuisine_styles", "diet_tags", "foods_avoid"]);
const ARROW = " → ";

const legacyArea = (c: CoachReviseChange): ProposalArea => {
  if (c.kind.startsWith("schedule")) return "schedule";
  if (c.area) return c.area;
  if (c.kind.startsWith("workout_")) return "workout";
  if (c.kind.startsWith("meal_") || LEGACY_MEAL_KINDS.has(c.kind)) return "meal";
  return "prefs";
};

const legacyPart = (c: CoachReviseChange, index: number): Part => {
  const key = `${c.kind}-${index}`;
  if (c.before != null && c.after != null) return only(pair(key, null, mini(c.before), mini(c.after)));
  const at = c.summary.indexOf(ARROW);
  if (at > 0) {
    const before = c.summary.slice(0, at).trim();
    return only(pair(key, null, mini(before), mini(c.summary.slice(at + ARROW.length).trim())));
  }
  return only(pair(key, null, null, mini(c.summary)));
};

/** Older API without `items`: the same groups from string changes. */
export const groupsFromChanges = (
  changes: readonly CoachReviseChange[],
  l: ProposalLabels,
): readonly ProposalGroup[] =>
  AREA_ORDER.flatMap((area) =>
    group(area, changes.flatMap((c, i) => (legacyArea(c) === area ? [legacyPart(c, i)] : [])), l, null),
  );

/** v2 items win; fall back to legacy `changes` when the API sent none. */
export const buildProposalGroups = (
  input: { readonly items?: readonly ReviseItem[] | null; readonly changes: readonly CoachReviseChange[] },
  l: ProposalLabels,
): readonly ProposalGroup[] =>
  input.items && input.items.length > 0 ? groupsFromItems(input.items, l) : groupsFromChanges(input.changes, l);

/** API prefixes dry-run replies with "Preview: "; the card already says it's a proposal. */
export const stripPreviewPrefix = (message: string): string => message.replace(/^Preview:\s*/i, "");

/**
 * Coach line kept with a pending proposal (screen-reader text): always the conditional
 * preview copy, so a preview never reads "Done". Plain replies pass through.
 */
export const previewReplyText = (message: string, proposes: boolean, previewCopy: string): string =>
  proposes ? previewCopy : stripPreviewPrefix(message);

/** AMI-181 `goalImpact` line; null / blank renders nothing. Used as the chip's a11y label. */
export const goalImpactLine = (impact: { readonly line: string } | null | undefined): string | null => {
  const line = impact?.line?.trim() ?? "";
  return line.length > 0 ? line : null;
};

const MONTH_DAY = /\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]* (\d{1,2})\b/g;

/**
 * s65 impact chip (`Still Feb 18`) from the server line. A stall reads `Goal stalls`;
 * a shift shows the new date (`Now Mar 3`); no date in the line → no chip.
 */
export const impactChip = (
  impact: { readonly line: string; readonly etaDeltaDays: number | null } | null | undefined,
  l: ProposalLabels,
): string | null => {
  const line = goalImpactLine(impact);
  if (!line || !impact) return null;
  if (impact.etaDeltaDays === null) return l.impact.stalls;
  const dates = [...line.matchAll(MONTH_DAY)];
  const last = dates[dates.length - 1];
  if (!last) return null;
  const date = `${last[1]} ${last[2]}`;
  return impact.etaDeltaDays === 0 ? l.impact.still(date) : l.impact.moved(date);
};
