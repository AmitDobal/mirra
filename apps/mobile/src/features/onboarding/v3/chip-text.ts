/**
 * Chips that write into existing free-text answers (AMI-194; no contract / D1 change):
 * lifestyle chips append phrases to `lifestyleNotes`; avoid chips build `foodsToAvoid`
 * ("peanuts, shellfish" + free text). Pure.
 */

const splitList = (text: string): string[] =>
  text
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);

const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

/** Avoid chips: is `label` in the comma list? */
export const hasAvoid = (foods: string, label: string): boolean => splitList(foods).some((t) => same(t, label));

/** Toggle a chip label in the comma list (lower-case, order kept). */
export const toggleAvoid = (foods: string, label: string): string => {
  const list = splitList(foods);
  const next = list.some((t) => same(t, label))
    ? list.filter((t) => !same(t, label))
    : [...list, label.toLowerCase()];
  return next.join(", ");
};

/** Free text typed under "Other": everything in the list that is not a chip label. */
export const avoidOther = (foods: string, chipLabels: readonly string[]): string =>
  splitList(foods)
    .filter((t) => !chipLabels.some((l) => same(l, t)))
    .join(", ");

/** Replace the free-text part, keeping chip picks first. */
export const setAvoidOther = (foods: string, chipLabels: readonly string[], other: string): string => {
  const chips = splitList(foods).filter((t) => chipLabels.some((l) => same(l, t)));
  const typed = other.trim();
  return [...chips, ...(typed ? [typed] : [])].join(", ");
};

/** Lifestyle chips: phrase ("Desk job.") present in the notes? */
export const hasPhrase = (notes: string, phrase: string): boolean => notes.includes(phrase);

/** Toggle a chip phrase in the notes; typed text stays where it was. */
export const togglePhrase = (notes: string, phrase: string): string => {
  if (notes.includes(phrase)) {
    return notes
      .replace(phrase, "")
      .replace(/\s{2,}/g, " ")
      .trim();
  }
  return notes.trim() ? `${notes.trim()} ${phrase}` : phrase;
};
