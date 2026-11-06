/**
 * Pure library search for `GET /v1/exercises` (AMI-200): normalized name + alias match
 * (exact, prefix, every-token prefix, compact substring), muscle / equipment / pattern /
 * level filters, stable ranking. No I/O; one index per isolate.
 */
import {
  MUSCLE_GROUP_IDS,
  MUSCLE_GROUP_OF,
  type ExerciseListQuery,
  type MuscleGroupId,
  type MuscleId,
} from "@mirra/contracts";

import { EQUIPMENT_ID_TOKENS, normalize, tokensOf } from "./normalize";
import type { LibraryExercise } from "./types";

/** Words a user may type for a muscle; normalized at index time. */
const MUSCLE_WORDS: Readonly<Record<MuscleId, readonly string[]>> = {
  chest: ["chest", "pec"],
  front_delts: ["shoulder", "delt"],
  side_delts: ["shoulder", "delt"],
  rear_delts: ["shoulder", "delt", "rear"],
  biceps: ["bicep", "arm"],
  triceps: ["tricep", "arm"],
  forearms: ["forearm", "grip", "arm"],
  traps: ["trap", "back"],
  lats: ["lat", "back"],
  upper_back: ["back"],
  lower_back: ["back"],
  abs: ["abs", "ab", "core"],
  obliques: ["oblique", "core"],
  quads: ["quad", "leg", "thigh"],
  adductors: ["adductor", "thigh", "leg"],
  hamstrings: ["hamstring", "leg"],
  glutes: ["glute", "butt", "leg"],
  calves: ["calf", "leg"],
};

/** Primary movers: pct ≥ 30, or the top muscle when none reaches it (matches `withRoles`). */
export const primaryMuscles = (e: Pick<LibraryExercise, "muscles">): MuscleId[] => {
  const strong = e.muscles.filter((m) => m.pct >= 30).map((m) => m.id);
  return strong.length ? strong : e.muscles.slice(0, 1).map((m) => m.id);
};

type Doc = {
  entry: LibraryExercise;
  name: string;
  nameTokens: string[];
  aliases: string[];
  aliasTokens: string[];
  /** Muscle + gear words (weakest token match). */
  tagWords: string[];
  compact: string[];
  primary: MuscleId[];
};

export type SearchIndex = { docs: readonly Doc[]; version: string };

/** FNV-1a 32-bit, base36. Stable across isolates; used for ETags and cursor signatures. */
export const fnv1a = (s: string): string => {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(36);
};

const toDoc = (entry: LibraryExercise): Doc => {
  const name = normalize(entry.name);
  const aliases = [...new Set([entry.id.replace(/_/g, " "), ...entry.aliases].map(normalize))].filter(Boolean);
  const primary = primaryMuscles(entry);
  const tagWords = [
    ...primary.flatMap((m) => MUSCLE_WORDS[m].map(normalize)),
    ...entry.equipment.flatMap((id) => EQUIPMENT_ID_TOKENS[id] ?? []),
  ];
  return {
    entry,
    name,
    nameTokens: tokensOf(name),
    aliases,
    aliasTokens: [...new Set(aliases.flatMap(tokensOf))],
    tagWords: [...new Set(tagWords)],
    compact: [name, ...aliases].map((s) => s.replace(/ /g, "")),
    primary,
  };
};

export const buildSearchIndex = (entries: readonly LibraryExercise[]): SearchIndex => ({
  docs: entries.map(toDoc),
  version: fnv1a(entries.map((e) => `${e.id}:${e.name}:${e.equipment.join("+")}`).join("|")),
});

const hasPrefix = (words: readonly string[], t: string) => words.some((w) => w.startsWith(t));

/** Per-token strength: whole name word > name prefix > muscle / gear tag > alias word > alias prefix. */
const tokenStrength = (doc: Doc, t: string): number => {
  if (doc.nameTokens.includes(t)) return 4;
  if (hasPrefix(doc.nameTokens, t)) return 3;
  if (hasPrefix(doc.tagWords, t)) return 2.5;
  if (doc.aliasTokens.includes(t)) return 2;
  return hasPrefix(doc.aliasTokens, t) ? 1.5 : 0;
};

/** Relevance of a doc for a normalized query; 0 = no match. */
export const scoreDoc = (doc: Doc, q: string, tokens: readonly string[]): number => {
  let tokenScore = 0;
  for (const t of tokens) {
    const s = tokenStrength(doc, t);
    if (s === 0) {
      tokenScore = -1;
      break;
    }
    tokenScore += s;
  }
  const compactQ = q.replace(/ /g, "");
  if (tokenScore < 0) {
    // "pull dow" vs "pulldown": the folded form only matches without spaces.
    return compactQ.length >= 3 && doc.compact.some((c) => c.includes(compactQ)) ? 15 : 0;
  }
  let score = tokenScore * 10;
  if (doc.name === q) score += 1000;
  else if (doc.aliases.includes(q)) score += 800;
  if (doc.name.startsWith(q)) score += 400;
  else if (tokens.length > 1 && doc.aliases.some((a) => a.startsWith(q))) score += 250;
  return score;
};

/** Normalized muscle word → muscle ids ("leg" → quads, hamstrings, …). */
const WORD_MUSCLES: ReadonlyMap<string, readonly MuscleId[]> = (() => {
  const out = new Map<string, MuscleId[]>();
  for (const [id, words] of Object.entries(MUSCLE_WORDS) as [MuscleId, readonly string[]][]) {
    for (const w of words.map(normalize)) out.set(w, [...(out.get(w) ?? []), id]);
  }
  return out;
})();

/** Muscles a query names when every token is a muscle word ("chest", "legs"); else null. */
export const queryMuscles = (tokens: readonly string[]): MuscleId[] | null => {
  if (!tokens.length || !tokens.every((t) => WORD_MUSCLES.has(t))) return null;
  return [...new Set(tokens.flatMap((t) => WORD_MUSCLES.get(t)!))];
};

type Filters = Pick<ExerciseListQuery, "muscle" | "equipment" | "pattern" | "level">;

const isGroup = (id: string): id is MuscleGroupId => (MUSCLE_GROUP_IDS as readonly string[]).includes(id);

/** Strongest involvement among the muscles a filter asks for (ranks a no-query muscle list). */
const filterPct = (doc: Doc, muscles: readonly string[]): number => {
  let best = 0;
  for (const m of doc.entry.muscles) {
    if (!doc.primary.includes(m.id)) continue;
    if (muscles.includes(m.id) || muscles.includes(MUSCLE_GROUP_OF[m.id])) best = Math.max(best, m.pct);
  }
  return best;
};

const passes = (doc: Doc, f: Filters): boolean => {
  const e = doc.entry;
  if (f.pattern && e.pattern !== f.pattern) return false;
  if (f.level && e.level !== f.level) return false;
  if (f.equipment.length && !f.equipment.some((id) => e.equipment.includes(id))) return false;
  if (f.muscle.length) {
    const groups = f.muscle.filter(isGroup);
    const ok = doc.primary.some((m) => f.muscle.includes(m) || groups.includes(MUSCLE_GROUP_OF[m]));
    if (!ok) return false;
  }
  return true;
};

const byName = (a: Doc, b: Doc) => a.entry.name.localeCompare(b.entry.name) || a.entry.id.localeCompare(b.entry.id);

/** Primary-mover involvement of the named muscles (0 when none is a primary mover). */
const musclePct = (doc: Doc, muscles: readonly MuscleId[]): number =>
  doc.entry.muscles.reduce((best, m) => (doc.primary.includes(m.id) && muscles.includes(m.id) ? Math.max(best, m.pct) : best), 0);

/**
 * Every match, ranked. Query: score desc, ranked lifts first, library order (originals are the
 * common lifts). A muscle-only query ("chest") ranks primary movers by involvement. No query:
 * with a muscle filter, involvement desc then name; otherwise name. Deterministic, so offset
 * cursors stay stable for a library version.
 */
export const searchLibrary = (index: SearchIndex, query: string, filters: Filters): LibraryExercise[] => {
  const q = normalize(query);
  const tokens = tokensOf(q);
  const pool = index.docs.filter((d) => passes(d, filters));
  if (!tokens.length) {
    if (!filters.muscle.length) return [...pool].sort(byName).map((d) => d.entry);
    const pct = (d: Doc) => (d.entry.standard ? 1000 : 0) + filterPct(d, filters.muscle);
    return [...pool].sort((a, b) => pct(b) - pct(a) || byName(a, b)).map((d) => d.entry);
  }
  const named = queryMuscles(tokens);
  const order = new Map(index.docs.map((d, i) => [d, i]));
  const scored = pool
    .map((d) => {
      const pct = named ? musclePct(d, named) : 0;
      return { d, s: pct > 0 ? 2000 + (d.entry.standard ? 100 : 0) + pct : Math.min(scoreDoc(d, q, tokens), named ? 90 : Infinity) };
    })
    .filter((x) => x.s > 0);
  const ranked = (d: Doc) => (d.entry.standard ? 1 : 0);
  scored.sort((a, b) => b.s - a.s || ranked(b.d) - ranked(a.d) || order.get(a.d)! - order.get(b.d)!);
  return scored.map((x) => x.d.entry);
};
