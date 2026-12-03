/** Pure helpers for the s65 plan chat screen (no RN imports, so `node --test` can load them). */

export type Quota = {
  /** Top-bar chip (`3 left`); null when usage is unknown or unlimited. */
  readonly chip: string | null;
  readonly chipLabel: string | null;
  /** AI replies are used up: show the one-line note (chips still work). */
  readonly out: boolean;
};

type QuotaCopy = {
  readonly left: (n: number) => string;
  readonly label: (n: number) => string;
};

/** AI (LLM) replies left today. Chips are rules-based and free, so they never count. */
export const quotaView = (usage: { used: number; limit: number } | null, l: QuotaCopy): Quota => {
  if (!usage || !Number.isFinite(usage.limit) || usage.limit <= 0) return { chip: null, chipLabel: null, out: false };
  const left = Math.max(0, Math.floor(usage.limit - usage.used));
  return { chip: l.left(left), chipLabel: l.label(left), out: left === 0 };
};

/** First `max` words of `text` (Volt bubble cap); adds an ellipsis when it cut. */
/** Longest line Volt says in a chat bubble. */
export const VOLT_LINE_MAX_WORDS = 15;

export const clipWords = (text: string, max: number): string => {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length <= max) return words.join(" ");
  return `${words.slice(0, max).join(" ").replace(/[.,;:!?]+$/, "")}…`;
};

/** Index of the newest coach entry (Volt sits there: ≤1 Volt per screen). -1 = none. */
export const lastCoachIndex = (messages: readonly { readonly role: "user" | "coach" }[]): number => {
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    if (messages[i]?.role === "coach") return i;
  }
  return -1;
};
