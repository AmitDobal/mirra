/**
 * End-of-onboarding motion (AMI-191, arch onboarding-v3-volt §6 + v2-motion §2.3). Pure timing
 * and gating so screens and tests share one table. Every helper returns `null` under reduced
 * motion: the screen then renders the final state with no draw-on, stagger or clip.
 */

/** S12c week reveal: day pills fill in 40 ms steps, then the cards rise 12 pt over 280 ms. */
export const WEEK_REVEAL = {
  dayStepMs: 40,
  dayMs: 220,
  /** Cards start once the last day pill has started filling. */
  cardsAfterMs: 80,
  cardStepMs: 60,
  cardMs: 280,
  rise: 12,
} as const;

/** S43 chart draw-on: band fades to its tint, the line draws, the goal dot pops last. */
export const CHART_DRAW = {
  bandMs: 400,
  lineDelayMs: 150,
  lineMs: 900,
  dotMs: 240,
  labelMs: 240,
} as const;

/** S43b milestone rows / band card: rise 12 pt, 280 ms, 80 ms stagger. */
export const ROW_REVEAL = { stepMs: 80, ms: 280, rise: 12, startMs: 120 } as const;

/** Commit: Volt celebrates for one beat, or stands still for 600 ms under reduced motion. */
export const COMMIT = {
  /** r5: Volt holds `celebrate` (squash, swap, hop, settle) this long before the hand-off. */
  celebrateMs: 900,
  reducedHoldMs: 600,
  /** Continue anyway if the clip never reports its end (stalled player). */
  failsafeExtraMs: 1200,
} as const;

export type WeekRevealPlan = {
  readonly days: readonly number[];
  readonly cards: readonly number[];
  readonly dayMs: number;
  readonly cardMs: number;
  readonly rise: number;
};

/** Per-item start delays for the week reveal, or null (reduced motion: static). */
export const weekRevealPlan = (reduced: boolean, dayCount = 7, cardCount = 3): WeekRevealPlan | null => {
  if (reduced) return null;
  const w = WEEK_REVEAL;
  const days = Array.from({ length: dayCount }, (_, i) => i * w.dayStepMs);
  const cardStart = Math.max(0, dayCount - 1) * w.dayStepMs + w.cardsAfterMs;
  const cards = Array.from({ length: cardCount }, (_, i) => cardStart + i * w.cardStepMs);
  return { days, cards, dayMs: w.dayMs, cardMs: w.cardMs, rise: w.rise };
};

export type ChartDrawPlan = {
  readonly bandMs: number;
  readonly lineDelayMs: number;
  readonly lineMs: number;
  /** The goal / end dot pops after the line lands. */
  readonly dotDelayMs: number;
  readonly dotMs: number;
  readonly totalMs: number;
};

/** Chart draw-on schedule, or null (reduced motion: final chart). */
export const chartDrawPlan = (reduced: boolean): ChartDrawPlan | null => {
  if (reduced) return null;
  const c = CHART_DRAW;
  const dotDelayMs = c.lineDelayMs + c.lineMs;
  return {
    bandMs: c.bandMs,
    lineDelayMs: c.lineDelayMs,
    lineMs: c.lineMs,
    dotDelayMs,
    dotMs: c.dotMs,
    totalMs: dotDelayMs + c.dotMs,
  };
};

/** Row start delays (milestones / band card), or null (reduced motion: static). */
export const rowRevealDelays = (reduced: boolean, count: number): readonly number[] | null =>
  reduced ? null : Array.from({ length: count }, (_, i) => ROW_REVEAL.startMs + i * ROW_REVEAL.stepMs);

export type CommitPlan = {
  /** Mount the HF clip (video, or its poster under reduced motion). */
  readonly clip: boolean;
  /** Expected wait before continuing (clip length or the 600 ms poster hold). */
  readonly waitMs: number;
  /** Hard stop: continue even if the clip never ends. */
  readonly failsafeMs: number;
};

/**
 * Commit beat after hold-to-commit. The clip always mounts (MotionClip shows the poster under
 * reduced motion and ends after 600 ms), so the hand-off path is the same in both modes.
 */
export const commitPlan = (reduced: boolean, clipMs: number): CommitPlan => {
  const waitMs = reduced ? COMMIT.reducedHoldMs : clipMs;
  return { clip: true, waitMs, failsafeMs: waitMs + COMMIT.failsafeExtraMs };
};

/**
 * Late-callback guard (arch §4.2): each commit run bumps a token; clip ends, timers and
 * frame callbacks carry theirs and are dropped when stale.
 */
export const createRunGuard = () => {
  let token = 0;
  return {
    next: (): number => {
      token += 1;
      return token;
    },
    isCurrent: (t: number): boolean => t === token,
    cancel: (): void => {
      token += 1;
    },
  };
};
