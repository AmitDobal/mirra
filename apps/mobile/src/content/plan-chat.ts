import type { VisualCopy } from "./visual-budget";

/**
 * Plan chat copy (Stitch s65, spec visual-first-r4 §4.13). Screens import labels, never
 * hardcode strings. Short on purpose (P8): replies ≤8 words plus one action.
 */
export const planChatCopy = {
  /** r6: the coach is `Ask Volt` everywhere. The route stays `/(tabs)/plan-chat`. */
  title: "Ask Volt",
  /** Volt welcome; clipped to `VOLT_LINE_MAX_WORDS` at render. */
  welcome: "What do you need?",
  /** Empty-chat teaching chips (r6-discoverability §7). The first one's text is fixed. */
  teach: {
    plan: "Build a 3-day plan",
    meals: "Make a meal plan",
    swap: (title: string) => `Swap today's ${title}`,
    swapRest: "Change this week",
    workout: "Make a workout",
  },
  composer: {
    placeholder: "Type a change…",
    locked: "Reply after you decide…",
    inputLabel: "Message your coach",
    send: "Send message",
  },
  preparing: "Preparing…",
  /** Screen-reader line for a proposal (the card itself carries no sentence). */
  preview: "Here is the change. Nothing updates until you apply.",
  /**
   * s65 icon chips. `label` is shown; `message` is what is sent (the rules parser knows
   * these phrases, so chips stay free and work when AI replies are used up).
   */
  quickAsks: [
    { id: "no_cables", label: "No cables", message: "No cable machines" },
    { id: "dumbbells", label: "Dumbbells only", message: "Only dumbbells" },
    { id: "shorter", label: "Shorter session", message: "Shorter session" },
    { id: "no_dairy", label: "No dairy", message: "No dairy" },
    { id: "veg_dinner", label: "Veg dinner", message: "Vegetarian dinner" },
    { id: "bench", label: "Prefer bench", message: "Prefer bench press" },
  ],
  card: {
    /** Screen-reader name of the proposal card (also the e2e anchor). */
    title: "Proposed changes",
    status: {
      applied: "Applied",
      dismissed: "Not applied",
      stale: "Expired",
    },
    change: "Change",
    apply: "Apply",
    applying: "Applying…",
  },
  /** Caps header per diff group (s65 `WORKOUT`). */
  sections: {
    workout: "WORKOUT",
    meal: "MEAL",
    schedule: "SCHEDULE",
    prefs: "PREFERENCES",
  },
  unit: {
    min: "min",
    kcal: "kcal",
    meals: (n: number) => (n === 1 ? "meal" : "meals"),
  },
  slot: {
    breakfast: "Breakfast",
    lunch: "Lunch",
    snack: "Snack",
    dinner: "Dinner",
  },
  impact: {
    still: (date: string) => `Still ${date}`,
    moved: (date: string) => `Now ${date}`,
    stalls: "Goal stalls",
  },
  quota: {
    left: (n: number) => `${n} left`,
    label: (n: number) => `${n} AI ${n === 1 ? "reply" : "replies"} left today`,
    out: "AI replies used up. Chips still work.",
  },
  reply: {
    applied: "Done. Plan updated.",
    nothingToApply: "Nothing to change. Plan stays.",
    dismissed: "Okay. What should change instead?",
    planChanged: "Plan changed. Send it again?",
    draftGone: "Preview expired. Send it again.",
  },
  error: {
    limit: "AI limit hit. Chips still work.",
    vague: "Say a bit more.",
    offline: "Couldn't reach the coach.",
    retry: "Try again",
  },
} as const;

/**
 * Worst case on the first screen: the thread with the quick asks, a proposal, the locked
 * composer and the quota line. (The empty chat shows the welcome and four teaching chips
 * instead of the quick asks; that is fewer words.)
 */
export const PLAN_CHAT_COPY: VisualCopy = [
  planChatCopy.title,
  planChatCopy.welcome,
  ...planChatCopy.quickAsks.map((q) => q.label),
  planChatCopy.sections.workout,
  planChatCopy.impact.still("Feb 18"),
  planChatCopy.card.change,
  planChatCopy.card.apply,
  planChatCopy.composer.locked,
  planChatCopy.quota.out,
];
