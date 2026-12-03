/**
 * Exercise detail hero (AMI-239): which athlete pose stands for a lift. The picture itself
 * comes from the person-art resolver, so it follows the user's sex. Pure (node tests).
 */
import type { PersonSlot } from "@/ui/kit/person-art";

type Lift = {
  readonly name: string;
  /** Catalog pose hint (`CatalogEntry.thumb`); unknown values fall through to the pattern. */
  readonly thumb?: string | null;
  readonly pattern?: string | null;
};

/** Checked in order: the lift name says more than the catalog hint (one hint covers several lifts). */
const BY_NAME: readonly (readonly [RegExp, PersonSlot])[] = [
  [/rowing machine|air bike|jump rope|stair climber|sprint|jog|\brun|walk|cardio|high knees|jumping jack|agility/, "run"],
  [/plank|crunch|sit[- ]?up|hollow|dead ?bug|leg raise|knee raise|roll[- ]?out|twist|woodchop|pallof/, "plank"],
  [/push[- ]?up|press[- ]?up/, "pushup"],
  [/pull[- ]?up|chin[- ]?up|pull[- ]?down|muscle[- ]?up|dead hang/, "pullup"],
  [/leg curl|hamstring curl|nordic|glute[- ]ham|glute kickback/, "deadlift"],
  [/curl/, "curl"],
  [/squat|lunge|leg press|step[- ]?up|leg extension|calf|wall sit/, "squat"],
  [/deadlift|\brdl\b|good morning|hip thrust|glute bridge|hinge|swing|back extension/, "deadlift"],
  [/push[- ]?down|triceps? extension|skull|triceps/, "pushdown"],
  [/\bfly\b|flye|crossover|pec deck/, "fly"],
  [/\brow\b|face pull|shrug/, "row"],
  [/incline/, "incline"],
  [/overhead|shoulder press|military|arnold|(lateral|front|y|t)[- ]raise|standing barbell press/, "press"],
  [/machine|plate[- ]loaded|chest press/, "machine"],
  [/(dumbbell|\bdb\b).*(press|bench)|(press|bench).*(dumbbell|\bdb\b)/, "dbpress"],
  [/bench|floor press|\bdip/, "bench"],
];

const BY_THUMB: Readonly<Record<string, PersonSlot>> = {
  bench: "bench",
  dbPress: "dbpress",
  inclineDb: "incline",
  machinePress: "machine",
  pushup: "pushup",
  cableFly: "fly",
  ohp: "press",
  pushdown: "pushdown",
  row: "row",
  rdl: "deadlift",
};

const BY_PATTERN: Readonly<Record<string, PersonSlot>> = {
  push: "press",
  pull: "row",
  legs: "squat",
  core: "plank",
};

/** Own keys only: a hint named "toString" must not resolve to a prototype member. */
const pick = (table: Readonly<Record<string, PersonSlot>>, key: unknown): PersonSlot | undefined =>
  typeof key === "string" && Object.hasOwn(table, key) ? table[key] : undefined;

/** Lift with no name match, no hint and no pattern: a neutral strength pose. */
export const DEFAULT_HERO_SLOT: PersonSlot = "press";

/** The pose for a lift. Always returns a slot, also for an empty or unknown lift. */
export const heroSlot = (lift: Lift): PersonSlot => {
  const n = typeof lift.name === "string" ? lift.name.toLowerCase() : "";
  for (const [re, slot] of BY_NAME) if (re.test(n)) return slot;
  return pick(BY_THUMB, lift.thumb) ?? pick(BY_PATTERN, lift.pattern) ?? DEFAULT_HERO_SLOT;
};
