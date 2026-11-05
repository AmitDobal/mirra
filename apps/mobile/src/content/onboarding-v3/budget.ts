/**
 * Word rule for onboarding v3 (arch `onboarding-v3-volt.md` §0, AMI-194). Counted: the Volt
 * bubble, info line, helper lines, placeholders and buttons. Not counted: option labels
 * (≤2 words each), numbers, units, header chrome and legal lines. Max 15 per screen.
 */
export const MAX_SCREEN_WORDS = 15;
export const MAX_OPTION_WORDS = 2;

/** One quiz / brand screen. Every visible string lives in one of these fields. */
export type ScreenCopy = {
  /** Volt's question (first a11y header on the screen). */
  readonly bubble: string;
  /** Text behind the bubble's info button (shown on tap). */
  readonly info?: string;
  readonly helpers?: readonly string[];
  readonly placeholder?: string;
  /** Primary + secondary buttons / links. */
  readonly buttons?: readonly string[];
  /** Option labels by id (not counted; ≤2 words each). */
  readonly options?: Readonly<Record<string, string>>;
};

/** One give-back screen: the big line is a number / answer echo (not counted). */
export type ReflectCopy = {
  readonly line: string;
};

const UNITS = new Set(["lb", "kg", "cm", "ft", "in", "min", "kcal", "%"]);

/** Words in a string: tokens with a letter, minus units and lone symbols ("·", "&", "→"). */
export const countWords = (text: string): number =>
  text
    .split(/\s+/)
    .map((t) => t.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, ""))
    .filter((t) => /\p{L}/u.test(t) && !UNITS.has(t.toLowerCase())).length;

/** Counted words on a screen. */
export const screenWords = (s: ScreenCopy): number =>
  [s.bubble, s.info ?? "", s.placeholder ?? "", ...(s.helpers ?? []), ...(s.buttons ?? [])].reduce(
    (n, t) => n + countWords(t),
    0,
  );

export const reflectWords = (r: ReflectCopy): number => countWords(r.line);
