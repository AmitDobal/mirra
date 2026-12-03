/**
 * History hub view models (spec r6-discoverability §5). Pure: no RN imports, runs under
 * `tsx --test`. Rows come from the user's own sessions, weigh-ins and check-ins; nothing is
 * invented, and a tile never shows a lone 0 (copy rule C-6).
 */
import { chipDate, localIso, signedNumber, weightNumber } from "../progress/progress-model";
import type { LoadUnit } from "../workout/load-units";

export const HUB_TABS = ["workouts", "meals", "weight", "checkIns"] as const;
export type HubTab = (typeof HUB_TABS)[number];

/** `?tab=` from a link: Fuel sends `meals`; anything unknown opens on Workouts. */
export const toHubTab = (param: string | string[] | undefined | null): HubTab => {
  const raw = (Array.isArray(param) ? param[0] : param)?.toLowerCase().replace(/[-_\s]/g, "") ?? "";
  if (raw === "meals") return "meals";
  if (raw === "weight") return "weight";
  if (raw === "checkins") return "checkIns";
  return "workouts";
};

/** `?anchor=` must be a real calendar date and never in the future; else today. */
export const toAnchor = (param: string | string[] | undefined | null, today: string): string => {
  const raw = Array.isArray(param) ? param[0] : param;
  if (!raw || !/^\d{4}-\d{2}-\d{2}$/.test(raw) || Number.isNaN(Date.parse(`${raw}T00:00:00Z`))) return today;
  return raw > today ? today : raw;
};

type Window = { readonly from: string; readonly to: string };

const inWindow = (date: string, w: Window): boolean => date >= w.from && date <= w.to;

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** Mirrors contracts `WorkoutHistorySession` (+ `templateId` from AMI-236; the title is the workout's name). */
export type SessionItem = {
  readonly id: string;
  readonly title: string | null;
  readonly startedAt: number;
  readonly endedAt: number | null;
  readonly minutes: number;
  readonly setsCompleted: number;
};

export type WorkoutRow = {
  readonly id: string;
  /** Local `YYYY-MM-DD` the session started (the day sheet opens for it). */
  readonly date: string;
  readonly weekday: string;
  readonly day: string;
  readonly title: string;
  /** `45 min · 11 sets`; a part with no number is left out. */
  readonly line: string;
  readonly done: boolean;
};

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export const sessionLine = (minutes: number, sets: number): string => {
  const parts: string[] = [];
  if (Number.isFinite(minutes) && minutes > 0) parts.push(`${Math.round(minutes)} min`);
  if (Number.isFinite(sets) && sets > 0) parts.push(plural(Math.round(sets), "set", "sets"));
  return parts.length ? parts.join(" · ") : "Started";
};

/** Newest first, only sessions that started inside the window. */
export const workoutRows = (sessions: readonly SessionItem[], w: Window): WorkoutRow[] =>
  [...sessions]
    .filter((s) => Number.isFinite(s.startedAt) && inWindow(localIso(s.startedAt), w))
    .sort((a, b) => b.startedAt - a.startedAt || b.id.localeCompare(a.id))
    .map((s) => {
      const d = new Date(s.startedAt);
      return {
        id: s.id,
        date: localIso(s.startedAt),
        weekday: WEEKDAYS[d.getDay()] ?? "",
        day: String(d.getDate()),
        title: s.title?.trim() || "Workout",
        line: sessionLine(s.minutes, s.setsCompleted),
        done: s.endedAt !== null,
      };
    });

export type TileView = { readonly value: number | string; readonly unit: string };

export const workoutTiles = (sessions: readonly SessionItem[], w: Window): { readonly count: TileView; readonly sets: TileView } => {
  const inside = sessions.filter((s) => Number.isFinite(s.startedAt) && inWindow(localIso(s.startedAt), w));
  const sets = inside.reduce((n, s) => n + (Number.isFinite(s.setsCompleted) ? Math.max(0, s.setsCompleted) : 0), 0);
  return {
    count: inside.length > 0 ? { value: inside.length, unit: inside.length === 1 ? "session" : "sessions" } : { value: "—", unit: "none yet" },
    sets: sets > 0 ? { value: sets, unit: sets === 1 ? "set" : "sets" } : { value: "—", unit: "none yet" },
  };
};

export type WeighIn = { readonly id: string; readonly kg: number; readonly loggedAt: number };

export type WeightRow = {
  readonly id: string;
  /** `79.6 kg` in the user's unit. */
  readonly title: string;
  /** `Dec 3`. */
  readonly line: string;
  /** Change vs the weigh-in before it (`−0.4`); null for the very first one. */
  readonly delta: string | null;
};

const chronological = (entries: readonly WeighIn[]): WeighIn[] =>
  [...entries].filter((e) => Number.isFinite(e.kg) && Number.isFinite(e.loggedAt)).sort((a, b) => a.loggedAt - b.loggedAt || a.id.localeCompare(b.id));

/** Newest first. The change is against the entry before it, even when that one is outside the window. */
export const weightRows = (entries: readonly WeighIn[], w: Window, unit: LoadUnit): WeightRow[] => {
  const sorted = chronological(entries);
  return sorted
    .map((e, i): WeightRow & { readonly date: string } => {
      const prev = sorted[i - 1];
      return {
        id: e.id,
        date: localIso(e.loggedAt),
        title: `${weightNumber(e.kg, unit)} ${unit}`,
        line: chipDate(e.loggedAt, ""),
        delta: prev ? signedNumber(e.kg - prev.kg, unit) : null,
      };
    })
    .filter((r) => inWindow(r.date, w))
    .reverse()
    .map(({ date: _date, ...row }) => row);
};

/** Oldest → newest values inside the window for the trend line (it draws nothing under two). */
export const weightTrend = (entries: readonly WeighIn[], w: Window): number[] =>
  chronological(entries)
    .filter((e) => inWindow(localIso(e.loggedAt), w))
    .map((e) => e.kg);

/**
 * `GET /v1/check-ins` item. `status` exists today; AMI-236 may add the plain answers
 * (`verdict`, `sleep`, `energy`), which win when present.
 */
export type CheckInItem = {
  readonly id: string;
  readonly localDate: string;
  readonly status: string;
  readonly verdict?: string | null;
  readonly sleep?: string | null;
  readonly energy?: number | null;
};

export type CheckInCopy = {
  readonly verdict: Readonly<Record<string, string>>;
  readonly verdictFallback: string;
  readonly status: Readonly<Record<string, string>>;
  readonly sleep: Readonly<Record<string, string>>;
  readonly energy: (n: number) => string;
};

export type CheckInRow = { readonly id: string; readonly title: string; readonly line: string };

const isoDateLabel = (iso: string): string => {
  const ms = Date.parse(`${iso}T12:00:00`);
  return Number.isNaN(ms) ? iso : chipDate(ms, iso);
};

/** Newest first: verdict as the title, then `date · sleep · energy` in plain words. */
export const checkInRows = (items: readonly CheckInItem[], w: Window, copy: CheckInCopy): CheckInRow[] =>
  [...items]
    .filter((c) => typeof c.localDate === "string" && inWindow(c.localDate, w))
    .sort((a, b) => b.localDate.localeCompare(a.localDate) || b.id.localeCompare(a.id))
    .map((c) => {
      const parts = [isoDateLabel(c.localDate)];
      const sleep = c.sleep ? copy.sleep[c.sleep] : undefined;
      if (sleep) parts.push(sleep);
      if (typeof c.energy === "number" && c.energy >= 1 && c.energy <= 5) parts.push(copy.energy(Math.round(c.energy)));
      if (parts.length === 1 && copy.status[c.status]) parts.push(copy.status[c.status] as string);
      return {
        id: c.id,
        title: (c.verdict && copy.verdict[c.verdict]) || copy.verdict[c.status] || copy.verdictFallback,
        line: parts.join(" · "),
      };
    });

/** Append a page; a row already on screen (retry, overlap) is not added twice. */
export const mergePages = <T extends { readonly id: string }>(prev: readonly T[], next: readonly T[]): T[] => {
  const seen = new Set(prev.map((p) => p.id));
  return [...prev, ...next.filter((n) => !seen.has(n.id))];
};

/** The API does not have this route yet (AMI-236 not merged): show an empty list, not an error. */
export const isMissingRoute = (err: unknown): boolean =>
  Boolean(err && typeof err === "object" && (err as { status?: unknown }).status === 404);

const DAY_MS = 86_400_000;
const shiftIso = (iso: string, days: number): string =>
  new Date(Date.parse(`${iso}T00:00:00.000Z`) + days * DAY_MS).toISOString().slice(0, 10);

/**
 * The server cuts session days in the profile time zone, the list in the device's. Ask for one
 * day more on each side and let `workoutRows` keep what is inside the window on this phone.
 */
export const paddedRange = (w: Window): Window => ({ from: shiftIso(w.from, -1), to: shiftIso(w.to, 1) });

export type ListState = "loading" | "error" | "empty" | "rows";

/**
 * What a list shows. Cached rows win over an error (offline: rows + the offline tag); the
 * sad Volt is only for a list that failed with nothing to show.
 */
export const listState = (input: { readonly rows: number; readonly loading: boolean; readonly failed: boolean }): ListState => {
  if (input.rows > 0) return "rows";
  if (input.loading) return "loading";
  return input.failed ? "error" : "empty";
};
