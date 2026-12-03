/**
 * Person art resolver (AMI-233, spec docs/02-design/r6-sex-imagery.md). Every picture of a
 * person that stands for the user goes through here: Male → a man, Female → a woman,
 * "Prefer not to say", unknown or not answered yet → a man. Trainers are characters and
 * do not use it. Nothing in this file imports React Native, so `node --test` covers the rules;
 * the `require` calls sit inside `load` and only run on the device.
 */
export type ArtSex = "female" | "male";
/** Scene poses (r5 heroes and thumbnails). */
export type ScenePersonSlot = "squat" | "curl" | "run" | "rest" | "press";
/** Exercise demo poses (AMI-239): one pair per movement on the exercise detail hero. */
export type DemoPersonSlot =
  | "bench"
  | "dbpress"
  | "incline"
  | "machine"
  | "pushup"
  | "fly"
  | "pushdown"
  | "row"
  | "pullup"
  | "deadlift"
  | "plank";
export type PersonSlot = ScenePersonSlot | DemoPersonSlot;

export const ART_SEXES: readonly ArtSex[] = ["female", "male"];
export const PERSON_SLOTS: readonly PersonSlot[] = [
  "squat", "curl", "run", "rest", "press",
  "bench", "dbpress", "incline", "machine", "pushup", "fly", "pushdown", "row", "pullup", "deadlift", "plank",
];

/** Any stored or quiz value → the art set. Only "female" picks the woman. */
export const artSex = (sex: unknown): ArtSex => (sex === "female" ? "female" : "male");

type Variant = {
  /** File name in `assets/cutouts/`, checked on disk by the test. */
  readonly file: string;
  readonly load: () => number;
};

type Entry = { readonly label: string } & Record<ArtSex, Variant>;

/** Transparent WebP pairs (512 or 640 px): same pose, framing and light for both sexes. */
export const PERSON_ART: Record<PersonSlot, Entry> = {
  squat: {
    label: "Athlete in a kettlebell squat",
    female: { file: "squat-female.webp", load: () => require("../../../assets/cutouts/squat-female.webp") },
    male: { file: "squat-male.webp", load: () => require("../../../assets/cutouts/squat-male.webp") },
  },
  curl: {
    label: "Athlete curling a dumbbell",
    female: { file: "curl-female.webp", load: () => require("../../../assets/cutouts/curl-female.webp") },
    male: { file: "curl-male.webp", load: () => require("../../../assets/cutouts/curl-male.webp") },
  },
  run: {
    label: "Athlete running",
    female: { file: "run-female.webp", load: () => require("../../../assets/cutouts/run-female.webp") },
    male: { file: "run-male.webp", load: () => require("../../../assets/cutouts/run-male.webp") },
  },
  rest: {
    label: "Athlete resting on a box",
    female: { file: "rest-female.webp", load: () => require("../../../assets/cutouts/rest-female.webp") },
    male: { file: "rest-male.webp", load: () => require("../../../assets/cutouts/rest-male.webp") },
  },
  press: {
    label: "Athlete pressing dumbbells overhead",
    female: { file: "press-female.webp", load: () => require("../../../assets/cutouts/press-female.webp") },
    male: { file: "press-male.webp", load: () => require("../../../assets/cutouts/press-male.webp") },
  },
  bench: {
    label: "Athlete bench pressing a barbell",
    female: { file: "bench-female.webp", load: () => require("../../../assets/cutouts/bench-female.webp") },
    male: { file: "bench-male.webp", load: () => require("../../../assets/cutouts/bench-male.webp") },
  },
  dbpress: {
    label: "Athlete pressing dumbbells on a bench",
    female: { file: "dbpress-female.webp", load: () => require("../../../assets/cutouts/dbpress-female.webp") },
    male: { file: "dbpress-male.webp", load: () => require("../../../assets/cutouts/dbpress-male.webp") },
  },
  incline: {
    label: "Athlete pressing dumbbells on an incline bench",
    female: { file: "incline-female.webp", load: () => require("../../../assets/cutouts/incline-female.webp") },
    male: { file: "incline-male.webp", load: () => require("../../../assets/cutouts/incline-male.webp") },
  },
  machine: {
    label: "Athlete on a chest press machine",
    female: { file: "machine-female.webp", load: () => require("../../../assets/cutouts/machine-female.webp") },
    male: { file: "machine-male.webp", load: () => require("../../../assets/cutouts/machine-male.webp") },
  },
  pushup: {
    label: "Athlete at the top of a push-up",
    female: { file: "pushup-female.webp", load: () => require("../../../assets/cutouts/pushup-female.webp") },
    male: { file: "pushup-male.webp", load: () => require("../../../assets/cutouts/pushup-male.webp") },
  },
  fly: {
    label: "Athlete doing a cable chest fly",
    female: { file: "fly-female.webp", load: () => require("../../../assets/cutouts/fly-female.webp") },
    male: { file: "fly-male.webp", load: () => require("../../../assets/cutouts/fly-male.webp") },
  },
  pushdown: {
    label: "Athlete doing a triceps pushdown",
    female: { file: "pushdown-female.webp", load: () => require("../../../assets/cutouts/pushdown-female.webp") },
    male: { file: "pushdown-male.webp", load: () => require("../../../assets/cutouts/pushdown-male.webp") },
  },
  row: {
    label: "Athlete rowing a barbell",
    female: { file: "row-female.webp", load: () => require("../../../assets/cutouts/row-female.webp") },
    male: { file: "row-male.webp", load: () => require("../../../assets/cutouts/row-male.webp") },
  },
  pullup: {
    label: "Athlete at the top of a pull-up",
    female: { file: "pullup-female.webp", load: () => require("../../../assets/cutouts/pullup-female.webp") },
    male: { file: "pullup-male.webp", load: () => require("../../../assets/cutouts/pullup-male.webp") },
  },
  deadlift: {
    label: "Athlete doing a Romanian deadlift",
    female: { file: "deadlift-female.webp", load: () => require("../../../assets/cutouts/deadlift-female.webp") },
    male: { file: "deadlift-male.webp", load: () => require("../../../assets/cutouts/deadlift-male.webp") },
  },
  plank: {
    label: "Athlete holding a forearm plank",
    female: { file: "plank-female.webp", load: () => require("../../../assets/cutouts/plank-female.webp") },
    male: { file: "plank-male.webp", load: () => require("../../../assets/cutouts/plank-male.webp") },
  },
};

/** The file a slot shows for a sex value (pure: used by tests and by `personArt`). */
export const personArtFile = (slot: PersonSlot, sex: unknown): string => PERSON_ART[slot][artSex(sex)].file;

/** The one way to get a person picture. */
export const personArt = (slot: PersonSlot, sex: unknown): { readonly source: number; readonly label: string } => ({
  source: PERSON_ART[slot][artSex(sex)].load(),
  label: PERSON_ART[slot].label,
});

export type PersonSexSources = {
  /** Onboarding draft: the quiz answer and whether the quiz was finished on this device. */
  readonly draft: { readonly sex: unknown; readonly completed: boolean };
  /** `GET /v1/me` profile sex; undefined until it loads. */
  readonly remote: unknown;
  /** SQLite profile sex on this device. */
  readonly local: unknown;
};

const known = (v: unknown): v is "female" | "male" | "unspecified" | "prefer_not" =>
  v === "female" || v === "male" || v === "unspecified" || v === "prefer_not";

/**
 * Where the sex comes from. While the quiz is open, the draft answer is the truth (the
 * profile does not exist yet, or belongs to the answers being replaced). After it, the
 * server profile wins, so a change in You → Details shows at once, including a change to
 * "Prefer not to say". Then the local row (offline), then the finished draft, then male.
 */
export const resolvePersonSex = ({ draft, remote, local }: PersonSexSources): ArtSex => {
  if (!draft.completed && known(draft.sex)) return artSex(draft.sex);
  if (known(remote)) return artSex(remote);
  if (known(local)) return artSex(local);
  return artSex(draft.sex);
};

/** Small lift thumbnails: the pose that matches the movement, cycling when the name says nothing. */
export const personSlotForLift = (name: string, index: number): PersonSlot => {
  const n = name.toLowerCase();
  if (/press|push|fly|raise|dip|bench|upper|chest|shoulder/.test(n)) return "press";
  if (/row|pull|curl|lat|chin/.test(n)) return "curl";
  if (/squat|lunge|deadlift|leg|hip|glute|calf|lower/.test(n)) return "squat";
  if (/run|sprint|jog|cardio|walk/.test(n)) return "run";
  const cycle: readonly PersonSlot[] = ["press", "curl", "squat"];
  return cycle[Math.abs(Math.trunc(index)) % cycle.length]!;
};
