/**
 * Person art resolver (AMI-233, spec docs/02-design/r6-sex-imagery.md). Every picture of a
 * person that stands for the user goes through here: Male → a man, Female → a woman,
 * "Prefer not to say", unknown or not answered yet → a man. Trainers are characters and
 * do not use it. Nothing in this file imports React Native, so `node --test` covers the rules;
 * the `require` calls sit inside `load` and only run on the device.
 */
export type ArtSex = "female" | "male";
export type PersonSlot = "squat" | "curl" | "run" | "rest" | "press";

export const ART_SEXES: readonly ArtSex[] = ["female", "male"];
export const PERSON_SLOTS: readonly PersonSlot[] = ["squat", "curl", "run", "rest", "press"];

/** Any stored or quiz value → the art set. Only "female" picks the woman. */
export const artSex = (sex: unknown): ArtSex => (sex === "female" ? "female" : "male");

type Variant = {
  /** File name in `assets/cutouts/`, checked on disk by the test. */
  readonly file: string;
  readonly load: () => number;
};

type Entry = { readonly label: string } & Record<ArtSex, Variant>;

/** 640 px transparent WebP pairs: same pose, framing and light for both sexes. */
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
