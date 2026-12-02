/**
 * Pure alerts inbox logic (s69, AMI-212): filters, kind → tile, day groups, short times, safe
 * routes and optimistic read updates. No React or icon imports so it runs under `node --test`.
 */
import { RANK_TITLE } from "@/content/rank";
import type { NotificationItem } from "@/lib/api";

export type AlertFilter = "all" | "unread" | "workouts" | "coach" | "nutrition";

export const FILTER_IDS: readonly AlertFilter[] = ["all", "unread", "workouts", "coach", "nutrition"];

/** Kinds behind each topic filter. Kinds a newer server adds show under All / Unread only. */
const FILTER_KINDS: Record<Exclude<AlertFilter, "all" | "unread">, readonly string[]> = {
  workouts: ["workout", "streak_at_risk", "badge_unlock"],
  coach: ["coach"],
  nutrition: ["nutrition"],
};

type Filterable = { readonly kind: string; readonly readAt: number | null };

export const matchesFilter = (filter: AlertFilter, n: Filterable): boolean => {
  if (filter === "all") return true;
  if (filter === "unread") return n.readAt == null;
  return FILTER_KINDS[filter].includes(n.kind);
};

export type TileTone = "lime" | "lilac" | "crimson" | "neutral";
export type TileIcon = "flame" | "trophy" | "dumbbell" | "food" | "coach" | "bell";

/** Spec §4.16: streak crimson, tier lime, food lavender, plan / coach / system grey. */
const KIND_TILE: Readonly<Record<string, { readonly tone: TileTone; readonly icon: TileIcon }>> = {
  streak_at_risk: { tone: "crimson", icon: "flame" },
  badge_unlock: { tone: "lime", icon: "trophy" },
  workout: { tone: "neutral", icon: "dumbbell" },
  nutrition: { tone: "lilac", icon: "food" },
  coach: { tone: "neutral", icon: "coach" },
  system: { tone: "neutral", icon: "bell" },
};

const FALLBACK_TILE = { tone: "neutral", icon: "bell" } as const;

/** Unknown kinds (older app, newer server) get the plain bell tile instead of crashing. */
export const tileFor = (kind: string): { readonly tone: TileTone; readonly icon: TileIcon } =>
  Object.prototype.hasOwnProperty.call(KIND_TILE, kind) ? KIND_TILE[kind]! : FALLBACK_TILE;

const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

/** s69 times: `now`, `18m`, `2h`, `1d` … `6d`, then a short date. */
export const shortAgo = (at: number, now: number = Date.now()): string => {
  const diff = Math.max(0, now - at);
  if (diff < MIN) return "now";
  if (diff < HOUR) return `${Math.floor(diff / MIN)}m`;
  if (diff < DAY) return `${Math.floor(diff / HOUR)}h`;
  if (diff < 7 * DAY) return `${Math.floor(diff / DAY)}d`;
  return new Date(at).toLocaleDateString(undefined, { month: "short", day: "numeric" });
};

const startOfDay = (at: number): number => {
  const d = new Date(at);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
};

export type AlertGroup<T> = { readonly id: "today" | "earlier"; readonly items: readonly T[] };

/** `Today` (local calendar day) then `Earlier`; empty groups are dropped, order is kept. */
export const groupByDay = <T extends { readonly createdAt: number }>(
  items: readonly T[],
  now: number = Date.now(),
): readonly AlertGroup<T>[] => {
  const cut = startOfDay(now);
  const today = items.filter((n) => n.createdAt >= cut);
  const earlier = items.filter((n) => n.createdAt < cut);
  const groups: AlertGroup<T>[] = [];
  if (today.length > 0) groups.push({ id: "today", items: today });
  if (earlier.length > 0) groups.push({ id: "earlier", items: earlier });
  return groups;
};

/** Header chip: `3`, `99+` above 99 (server caps the count at 100). */
export const unreadLabel = (count: number): string => (count > 99 ? "99+" : String(count));

/**
 * In-app paths only. Rejects schemes (`https:`, `mirra:`), protocol-relative `//host` and
 * anything that is not a string, so a bad payload never opens a browser or crashes the push.
 */
export const safeRoute = (route: unknown): string | null => {
  if (typeof route !== "string") return null;
  const r = route.trim();
  if (!r.startsWith("/") || r.startsWith("//") || /\s/.test(r)) return null;
  return r;
};

/** One pill per row: needs both a label and a safe route. */
export const rowPill = (payload: NotificationItem["payload"]): { label: string; route: string } | null => {
  const route = safeRoute(payload?.route);
  const label = payload?.label?.trim();
  return route && label ? { label, route } : null;
};

/**
 * PM decision D1: the `rank_volt` tier shows as Surge. Rows stored before the server copy change
 * still say "Volt", so badge rows map the old title on display. Other kinds are left alone.
 */
const OLD_VOLT = /\bVolt\b/g;
export const displayText = (kind: string, text: string): string =>
  kind === "badge_unlock" ? text.replace(OLD_VOLT, RANK_TITLE.rank_volt ?? "Surge") : text;

type Readable = { readonly id: string; readonly readAt: number | null };

/** Optimistic single read. Same array back when nothing changes (already read / unknown id). */
export const markReadIn = <T extends Readable>(items: readonly T[], id: string, now: number): readonly T[] => {
  const target = items.find((n) => n.id === id);
  if (!target || target.readAt != null) return items;
  return items.map((n) => (n.id === id ? { ...n, readAt: now } : n));
};

/** Optimistic mark-all: every unread row gets `now`; read rows keep their time. */
export const markAllIn = <T extends Readable>(items: readonly T[], now: number): readonly T[] =>
  items.map((n) => (n.readAt == null ? { ...n, readAt: now } : n));

export type EmptyKind = "failed" | "none" | "unread" | "filter";

/** Which empty line to show: error wins, then a truly empty inbox, then the filter. */
export const emptyKind = (error: boolean, hasAny: boolean, filter: AlertFilter): EmptyKind => {
  if (error && !hasAny) return "failed";
  if (!hasAny) return "none";
  return filter === "unread" ? "unread" : "filter";
};
