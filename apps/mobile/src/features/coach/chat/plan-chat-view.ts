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

export type TeachChipId = "plan" | "meals" | "swap" | "workout";

type TeachCopy = {
  readonly plan: string;
  readonly meals: string;
  readonly swap: (title: string) => string;
  readonly swapRest: string;
  readonly workout: string;
};

/** Longest workout title that still fits a chip; past it the chip says `Swap today's workout`. */
export const TEACH_TITLE_MAX = 18;

/**
 * The four teaching chips of an empty chat (r6-discoverability §7). The swap chip uses today's
 * real title (`Swap today's push day`); a rest day, an unknown plan or a long title falls
 * back to a line that is still true.
 */
export const teachChips = (
  todayTitle: string | null | undefined,
  copy: TeachCopy,
): readonly { readonly id: TeachChipId; readonly label: string }[] => {
  const title = todayTitle?.trim().toLowerCase() ?? "";
  const swap = !title ? copy.swapRest : copy.swap(title.length <= TEACH_TITLE_MAX ? title : "workout");
  return [
    { id: "plan", label: copy.plan },
    { id: "meals", label: copy.meals },
    { id: "swap", label: swap },
    { id: "workout", label: copy.workout },
  ];
};
