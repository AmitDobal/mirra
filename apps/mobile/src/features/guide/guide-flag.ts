/**
 * First-run guide flag (spec r6-discoverability §3). Once per user id, kept on the device.
 * Pure: storage is injected, so this file runs under `tsx --test`.
 *
 * The flag is written when the guide opens, not when it closes, so a crash or a kill with
 * the sheet open never shows it twice. The key is not in `SEEN_KEYS`: signing out and back
 * in must not replay the guide. A reinstall shows it once more; that is fine.
 */
export const GUIDE_SEEN_KEY = "mirra.guide_seen";
/** Accounts remembered on one phone; the oldest go first. */
export const GUIDE_SEEN_MAX = 12;

/** user id → epoch ms the guide opened. */
export type GuideSeen = Readonly<Record<string, number>>;

export type GuideStorage = {
  readonly get: (key: string) => Promise<string | null>;
  readonly set: (key: string, value: string) => Promise<void>;
};

export const parseGuideSeen = (raw: string | null): GuideSeen => {
  if (!raw) return {};
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    return Object.fromEntries(
      Object.entries(parsed as Record<string, unknown>).filter(
        (e): e is [string, number] => typeof e[1] === "number" && Number.isFinite(e[1]),
      ),
    );
  } catch {
    return {};
  }
};

export const shouldShowGuide = (seen: GuideSeen, userId: string | null | undefined): boolean =>
  Boolean(userId) && seen[userId as string] === undefined;

export const markGuideSeen = (seen: GuideSeen, userId: string, now: number): GuideSeen => {
  const next = Object.entries({ ...seen, [userId]: now }).sort((a, b) => b[1] - a[1]);
  return Object.fromEntries(next.slice(0, GUIDE_SEEN_MAX));
};

export const createGuideFlag = (storage: GuideStorage) => {
  /** Opened in this app run: covers a failed write and a second focus during the write. */
  const opened = new Set<string>();
  return {
    /** True when this user has never seen the guide. A broken read answers false (never nag). */
    due: async (userId: string | null | undefined): Promise<boolean> => {
      if (!userId || opened.has(userId)) return false;
      try {
        return shouldShowGuide(parseGuideSeen(await storage.get(GUIDE_SEEN_KEY)), userId);
      } catch {
        return false;
      }
    },
    /** Call as the guide opens. Never throws. */
    markOpened: async (userId: string, now: number): Promise<void> => {
      opened.add(userId);
      try {
        const seen = parseGuideSeen(await storage.get(GUIDE_SEEN_KEY));
        await storage.set(GUIDE_SEEN_KEY, JSON.stringify(markGuideSeen(seen, userId, now)));
      } catch {
        /* the in-memory mark still stops a repeat in this run */
      }
    },
  };
};

/**
 * Sheet phases on Today. `checking` until the flag is read; `guide` while it is open;
 * `closed` until Today is focused again (so the alerts soft-ask waits one focus); `clear` after.
 */
export type GuidePhase = "checking" | "guide" | "closed" | "clear";

/** The alerts soft-ask may show only when the guide is out of the way (spec §3 sheet stack). */
export const softAskAllowed = (phase: GuidePhase): boolean => phase === "clear";

/** Phase when Today gains focus again. */
export const phaseOnFocus = (phase: GuidePhase): GuidePhase => (phase === "closed" ? "clear" : phase);

/** AI entries carry the `Pro` tag for a free account; the other two open working no-AI screens. */
export const entryLocked = (id: "askVolt" | "rebuild" | "mealPlan" | "myWorkouts", isPro: boolean): boolean =>
  !isPro && (id === "askVolt" || id === "rebuild");
