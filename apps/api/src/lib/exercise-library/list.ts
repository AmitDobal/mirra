/** `GET /v1/exercises` paging (AMI-200): offset cursors signed by query + library version. Pure. */
import type { ExerciseListItem, ExerciseListQuery, ExerciseListResponse } from "@mirra/contracts";

import { fnv1a, primaryMuscles, searchLibrary, type SearchIndex } from "./search";
import { isBodyweight, isLoadPerHand, type LibraryExercise } from "./types";

const toBase64Url = (s: string): string => btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const fromBase64Url = (s: string): string => {
  const padded = s.replace(/-/g, "+").replace(/_/g, "/");
  return atob(padded + "=".repeat((4 - (padded.length % 4)) % 4));
};

/** Same query + filters (any order, any case) → same key. Limit is not part of it. */
export const querySignature = (q: ExerciseListQuery, version: string): string =>
  fnv1a(
    [
      version,
      q.query.trim().toLowerCase(),
      [...q.muscle].sort().join(","),
      [...q.equipment].sort().join(","),
      q.pattern ?? "",
      q.level ?? "",
    ].join("|"),
  );

export const encodeListCursor = (offset: number, sig: string): string => toBase64Url(`${offset}.${sig}`);

/** Offset for a cursor, or null when it is malformed or was issued for another query / library. */
export const decodeListCursor = (raw: string, sig: string): number | null => {
  try {
    const [off, s] = fromBase64Url(raw).split(".");
    const n = Number(off);
    return s === sig && Number.isInteger(n) && n > 0 ? n : null;
  } catch {
    return null;
  }
};

export const listItem = (e: LibraryExercise): ExerciseListItem => {
  const primary = primaryMuscles(e);
  return {
    canonicalId: e.id,
    name: e.name,
    pattern: e.pattern,
    movement: e.movement ?? "isolation",
    level: e.level ?? "intermediate",
    primaryMuscle: primary[0]!,
    muscles: e.muscles.map((m) => ({ id: m.id, pct: m.pct, role: primary.includes(m.id) ? "primary" : "secondary" })),
    equipment: e.equipment,
    scoring: e.scoring,
    bodyweight: isBodyweight(e),
    loadPerHand: isLoadPerHand(e),
    ranked: e.standard != null,
    cue: e.cue ?? "",
  };
};

export type ListPage = { body: ExerciseListResponse; sig: string; offset: number } | { error: "cursor" };

export const listPage = (index: SearchIndex, q: ExerciseListQuery): ListPage => {
  const sig = querySignature(q, index.version);
  let offset = 0;
  if (q.cursor) {
    const at = decodeListCursor(q.cursor, sig);
    if (at === null) return { error: "cursor" };
    offset = at;
  }
  const all = searchLibrary(index, q.query, q);
  const items = all.slice(offset, offset + q.limit).map(listItem);
  const next = offset + q.limit;
  return {
    body: { items, nextCursor: next < all.length ? encodeListCursor(next, sig) : null, total: all.length },
    sig,
    offset,
  };
};
