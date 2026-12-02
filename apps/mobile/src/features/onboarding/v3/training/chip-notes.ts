/**
 * Chip → free-text rules for onboarding v3 (AMI-196, arch v3 §1.2). No contract or D1 change:
 * lifestyle chips write phrases into `lifestyleNotes`, avoid chips write words into
 * `foodsToAvoid`. Rules: toggling a chip adds or removes exactly its phrase; typed text is
 * never overwritten. Stored order is chips first (chip order), then the typed part. Pure.
 */

export type ChipSplit = {
  /** Chip phrases / words present, in chip order. */
  readonly picked: readonly string[];
  /** Everything else, as typed (leading space trimmed, trailing kept for live typing). */
  readonly typed: string;
};

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

// ── Lifestyle: sentence phrases ("Desk job.") inside `lifestyleNotes` ───────────────────

/** Split notes into chip phrases (whole-phrase matches only) and the typed rest. */
export const splitNotes = (notes: string, phrases: readonly string[]): ChipSplit => {
  let rest = notes;
  const picked: string[] = [];
  for (const phrase of phrases) {
    const re = new RegExp(`(^|\\s)${escape(phrase)}(?=\\s|$)`);
    if (!re.test(rest)) continue;
    picked.push(phrase);
    rest = rest.replace(re, "$1");
  }
  return { picked, typed: rest.replace(/^\s+/, "").replace(/ {2,}/g, " ") };
};

export const joinNotes = (picked: readonly string[], typed: string): string =>
  [picked.join(" "), typed.replace(/^\s+/, "")].filter((s) => s.trim().length > 0).join(" ");

export const hasNotePhrase = (notes: string, phrase: string, phrases: readonly string[]): boolean =>
  splitNotes(notes, phrases).picked.includes(phrase);

/** Toggle one chip phrase; the typed part stays exactly as it was. */
export const toggleNotePhrase = (notes: string, phrase: string, phrases: readonly string[]): string => {
  const { picked, typed } = splitNotes(notes, phrases);
  const next = picked.includes(phrase) ? picked.filter((p) => p !== phrase) : [...picked, phrase];
  return joinNotes(
    phrases.filter((p) => next.includes(p)),
    typed,
  );
};

/** Replace the typed part; chip phrases stay. */
export const setNoteTyped = (notes: string, phrases: readonly string[], typed: string): string =>
  joinNotes(splitNotes(notes, phrases).picked, typed);

// ── Avoid: comma list of words ("peanuts, tree nuts, kiwi") in `foodsToAvoid` ───────────

/** `foodsAvoid` is capped at 200 chars by the preferences contract (edit sheet later). */
export const AVOID_MAX = 200;

/** Leading chip words (any case) are picks; the raw remainder is the typed part. */
export const splitAvoid = (foods: string, words: readonly string[]): ChipSplit => {
  const parts = foods.split(",");
  const picked: string[] = [];
  let i = 0;
  for (; i < parts.length; i += 1) {
    const hit = words.find((w) => same(w, parts[i] ?? ""));
    if (!hit) break;
    if (!picked.includes(hit)) picked.push(hit);
  }
  const typed = parts.slice(i).join(",").replace(/^\s+/, "");
  return { picked: words.filter((w) => picked.includes(w)), typed };
};

export const joinAvoid = (picked: readonly string[], typed: string): string =>
  [picked.join(", "), typed.replace(/^\s+/, "")].filter((s) => s.trim().length > 0).join(", ");

export const hasAvoidWord = (foods: string, word: string, words: readonly string[]): boolean =>
  splitAvoid(foods, words).picked.includes(word);

/** Toggle one chip word; a typed duplicate of an added word is dropped, the rest is kept. */
export const toggleAvoidWord = (foods: string, word: string, words: readonly string[]): string => {
  const { picked, typed } = splitAvoid(foods, words);
  if (picked.includes(word)) return joinAvoid(picked.filter((w) => w !== word), typed);
  const typedKept = typed.includes(",")
    ? typed
        .split(",")
        .filter((t) => !same(t, word))
        .join(",")
        .replace(/^\s+/, "")
    : same(typed, word)
      ? ""
      : typed;
  return joinAvoid(
    words.filter((w) => w === word || picked.includes(w)),
    typedKept,
  );
};

/** Replace the typed part (Other); chip words stay first. */
export const setAvoidTyped = (foods: string, words: readonly string[], typed: string): string =>
  joinAvoid(splitAvoid(foods, words).picked, typed);

/** Room left for typed text so the stored string stays within `AVOID_MAX`. */
export const avoidTypedRoom = (foods: string, words: readonly string[]): number => {
  const { picked } = splitAvoid(foods, words);
  const chips = picked.join(", ");
  return Math.max(0, AVOID_MAX - chips.length - (chips ? 2 : 0));
};
