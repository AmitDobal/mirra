/**
 * Pure state for AMI-200 library search: params key, page merge, bounded page cache,
 * recent searches, owned equipment. No React Native imports (node tests).
 */
import type { ExerciseListItem, ExerciseListResponse, LibraryEquipmentId } from "@mirra/contracts";

export type SearchParams = {
  readonly query: string;
  readonly muscle: readonly string[];
  readonly equipment: readonly string[];
};

export type SearchPages = {
  readonly items: readonly ExerciseListItem[];
  readonly nextCursor: string | null;
  readonly total: number;
  readonly at: number;
};

/** Same search (any chip order, any case, extra spaces) → same key. */
export const searchKey = (p: SearchParams): string =>
  JSON.stringify([p.query.trim().toLowerCase().replace(/\s+/g, " "), [...p.muscle].sort(), [...p.equipment].sort()]);

/** Append a page, dropping ids already shown (a cursor page never repeats a row). */
export const mergePage = (prev: SearchPages | null, page: ExerciseListResponse, now: number): SearchPages => {
  const seen = new Set(prev?.items.map((i) => i.canonicalId));
  const fresh = page.items.filter((i) => !seen.has(i.canonicalId));
  return { items: [...(prev?.items ?? []), ...fresh], nextCursor: page.nextCursor, total: page.total, at: now };
};

export const CACHE_TTL_MS = 5 * 60_000;
const MAX_KEYS = 30;

/** Small LRU of loaded searches so chips toggle back instantly. */
export const createPageCache = () => {
  const map = new Map<string, SearchPages>();
  return {
    get(key: string, now: number): SearchPages | null {
      const hit = map.get(key);
      if (!hit || now - hit.at > CACHE_TTL_MS) return null;
      map.delete(key);
      map.set(key, hit);
      return hit;
    },
    set(key: string, value: SearchPages): void {
      map.delete(key);
      map.set(key, value);
      while (map.size > MAX_KEYS) map.delete(map.keys().next().value!);
    },
    drop(key: string): void {
      map.delete(key);
    },
    clear(): void {
      map.clear();
    },
  };
};

export const MAX_RECENT = 6;

/** Most recent first, case-insensitive dedupe, ignores 1-letter noise. */
export const pushRecent = (list: readonly string[], query: string, max = MAX_RECENT): string[] => {
  const q = query.trim().replace(/\s+/g, " ");
  if (q.length < 2) return [...list];
  return [q, ...list.filter((x) => x.toLowerCase() !== q.toLowerCase())].slice(0, max);
};

export const parseRecent = (raw: string | null): string[] => {
  try {
    const v: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string").slice(0, MAX_RECENT) : [];
  } catch {
    return [];
  }
};

const ALL_GEAR: readonly LibraryEquipmentId[] = [
  "barbell",
  "dumbbells",
  "kettlebell",
  "cables",
  "machines",
  "bands",
  "bodyweight",
  "medicine_ball",
];

/** Onboarding equipment ids → library gear the user owns. Full gym = everything. */
export const ownedEquipment = (ids: readonly string[]): LibraryEquipmentId[] => {
  if (ids.includes("full_gym")) return [...ALL_GEAR];
  const out = new Set<LibraryEquipmentId>(["bodyweight"]);
  for (const id of ids) {
    if (id === "home_minimal") ["bands", "dumbbells"].forEach((g) => out.add(g as LibraryEquipmentId));
    else if ((ALL_GEAR as readonly string[]).includes(id)) out.add(id as LibraryEquipmentId);
  }
  return [...out];
};
