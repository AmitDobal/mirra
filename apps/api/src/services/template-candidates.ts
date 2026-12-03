import type { MuscleId, TemplateExperience, TemplateFocus } from "@mirra/contracts";

import { EXERCISE_LIBRARY } from "../data/exercises";
import { primaryMuscles, type LibraryExercise } from "../lib/exercise-library";
import type { TemplateCandidate } from "../ports/template-generator";

/**
 * AMI-236 §7 "candidates first": the server filters the catalog before any model call, so the
 * output can only name lifts the user can do. Pure.
 */

export const MAX_CANDIDATES = 80;

const UPPER: MuscleId[] = ["chest", "lats", "upper_back", "front_delts", "side_delts", "rear_delts", "biceps", "triceps", "traps"];
const LOWER: MuscleId[] = ["quads", "hamstrings", "glutes", "calves", "adductors"];

export const FOCUS_MUSCLES: Record<TemplateFocus, MuscleId[]> = {
  full_body: [],
  upper: UPPER,
  lower: LOWER,
  push: ["chest", "front_delts", "side_delts", "triceps"],
  pull: ["lats", "upper_back", "rear_delts", "biceps", "traps", "forearms"],
  legs: LOWER,
  core: ["abs", "obliques", "lower_back"],
  chest: ["chest"],
  back: ["lats", "upper_back", "lower_back", "traps"],
  shoulders: ["front_delts", "side_delts", "rear_delts"],
  arms: ["biceps", "triceps", "forearms"],
  glutes: ["glutes", "hamstrings"],
};

const ALL_KIT = ["barbell", "dumbbells", "kettlebell", "cables", "machines", "bands", "bodyweight", "bench", "medicine_ball"];

/** Onboarding equipment ids (+ training location) → library equipment ids. Bodyweight always. */
export const kitOf = (equipment: readonly string[], location: string | null): Set<string> => {
  const kit = new Set<string>(["bodyweight"]);
  if (equipment.length === 0 || equipment.includes("full_gym")) ALL_KIT.forEach((k) => kit.add(k));
  for (const e of equipment) {
    if (e === "home_minimal") ["bands", "dumbbells"].forEach((k) => kit.add(k));
    else if (ALL_KIT.includes(e)) kit.add(e);
  }
  if (location === "hotel") {
    for (const k of [...kit]) if (!["bodyweight", "dumbbells", "bands"].includes(k)) kit.delete(k);
  }
  return kit;
};

const LEVELS: Record<TemplateExperience, string[]> = {
  beginner: ["beginner"],
  intermediate: ["beginner", "intermediate"],
  advanced: ["beginner", "intermediate", "advanced"],
};

/** Small keyword table: an injury word drops lifts that load that joint. */
const AVOID_RULES: { when: RegExp; drop: RegExp }[] = [
  { when: /\bknees?\b/i, drop: /lunge|jump|pistol|sissy|split squat|step.?up|box|leg extension|deep squat/i },
  { when: /\bshoulders?\b|overhead/i, drop: /overhead|military|push press|snatch|handstand|upright row|behind the neck|\bdips?\b|arnold/i },
  { when: /\b(lower )?back\b|spine|disc/i, drop: /deadlift|good morning|bent.?over|barbell row|back extension|hyperextension|jefferson/i },
  { when: /\bwrists?\b/i, drop: /front squat|clean|handstand|push.?up/i },
  { when: /\belbows?\b/i, drop: /skull|close.?grip|\bdips?\b|french press/i },
  { when: /\bhips?\b/i, drop: /sumo|pistol|adductor|deep squat|cossack/i },
  { when: /\bjump(s|ing)?\b|impact|plyo/i, drop: /jump|plyo|burpee|bound/i },
];

const STOP = new Set(["avoid", "please", "with", "have", "from", "that", "this", "pain", "injury", "injured", "hurt", "hurts", "sore", "bad", "no", "not", "any", "dont", "don't", "without", "my", "the", "and"]);

/** Lowercased name + aliases. */
const textOf = (e: LibraryExercise): string => [e.name, ...e.aliases].join(" | ").toLowerCase();

export const avoidFilter = (avoid: string | null | undefined): ((e: LibraryExercise) => boolean) => {
  const text = avoid?.trim() ?? "";
  if (!text) return () => true;
  const drops = AVOID_RULES.filter((r) => r.when.test(text)).map((r) => r.drop);
  const words = text
    .toLowerCase()
    .split(/[^a-z-]+/)
    .filter((w) => w.length >= 4 && !STOP.has(w));
  return (e) => {
    const t = textOf(e);
    return !drops.some((d) => d.test(t)) && !words.some((w) => t.includes(w));
  };
};

const COMPOUND = new Set(["squat", "hinge", "lunge", "horizontal_push", "vertical_push", "horizontal_pull", "vertical_pull"]);

const rankOf = (e: LibraryExercise, focusMuscles: ReadonlySet<MuscleId>): number => {
  const prim = primaryMuscles(e);
  const hit = e.muscles.filter((m) => focusMuscles.has(m.id)).reduce((s, m) => s + m.pct, 0);
  const primHit = prim.some((m) => focusMuscles.has(m)) ? 100 : 0;
  const compoundBonus = COMPOUND.has(e.movement ?? "") ? 20 : 0;
  return primHit + hit + compoundBonus;
};

export const toCandidate = (e: LibraryExercise, rank: number): TemplateCandidate => ({
  id: e.id,
  name: e.name,
  movement: e.movement ?? "isolation",
  primaryMuscle: primaryMuscles(e)[0]!,
  scoring: e.scoring,
  compound: COMPOUND.has(e.movement ?? ""),
  rank,
});

export type CandidateQuery = {
  focus: TemplateFocus[];
  kit: ReadonlySet<string>;
  experience: TemplateExperience;
  avoid?: string | null;
  avoidExerciseIds?: readonly string[];
  library?: readonly LibraryExercise[];
};

/** Equipment ⊆ kit, level ≤ experience, not avoided; ranked by focus match, capped at 80. */
export const buildCandidates = (q: CandidateQuery): TemplateCandidate[] => {
  const library = q.library ?? EXERCISE_LIBRARY;
  const levels = LEVELS[q.experience];
  const avoidIds = new Set(q.avoidExerciseIds ?? []);
  const keep = avoidFilter(q.avoid);
  const focusMuscles = new Set(q.focus.flatMap((f) => FOCUS_MUSCLES[f]));
  const fits = (e: LibraryExercise) =>
    e.equipment.every((k) => q.kit.has(k)) && levels.includes(e.level ?? "intermediate") && !avoidIds.has(e.id) && keep(e);
  let pool = library.filter(fits);
  if (pool.length < 3) {
    // Nothing fits (no kit + avoid everything): bodyweight lifts, avoid rules relaxed. Never empty.
    pool = library.filter((e) => e.equipment.every((k) => k === "bodyweight") && !avoidIds.has(e.id));
    if (pool.length < 3) pool = library.filter((e) => e.equipment.every((k) => k === "bodyweight"));
  }
  const ranked = pool
    .map((e) => ({ e, rank: focusMuscles.size ? rankOf(e, focusMuscles) : COMPOUND.has(e.movement ?? "") ? 50 : 10 }))
    .sort((a, b) => b.rank - a.rank || a.e.id.localeCompare(b.e.id));
  if (focusMuscles.size) {
    const onFocus = ranked.filter((r) => primaryMuscles(r.e).some((m) => focusMuscles.has(m)));
    if (onFocus.length >= 6) return onFocus.slice(0, MAX_CANDIDATES).map((r) => toCandidate(r.e, r.rank));
  }
  return ranked.slice(0, MAX_CANDIDATES).map((r) => toCandidate(r.e, r.rank));
};
