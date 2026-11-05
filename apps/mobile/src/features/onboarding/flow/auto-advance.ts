/**
 * Auto-advance controller for single-pick steps (AMI-194, arch v3 §1.2). Pure: timers are
 * injected so `node --test` covers the rules.
 * - pick → `onPick` (haptic + Volt cheer) → `onAdvance` after `AUTO_ADVANCE_MS`
 * - a second pick inside the window is ignored (no double push, no re-pick)
 * - `cancel()` (blur / unmount) drops a pending advance
 * - disabled (screen reader on): picks only select; the screen shows `Next` instead
 */
export const AUTO_ADVANCE_MS = 350;

export type TimerApi = {
  readonly set: (fn: () => void, ms: number) => unknown;
  readonly clear: (handle: unknown) => void;
};

export type AutoAdvanceOptions = {
  readonly onPick: () => void;
  readonly onAdvance: () => void;
  readonly timers: TimerApi;
  readonly delayMs?: number;
};

export type AutoAdvance = {
  /** Returns `true` when this pick was accepted (and the select should be applied). */
  pick: (enabled: boolean) => boolean;
  cancel: () => void;
  readonly pending: () => boolean;
};

export const createAutoAdvance = (opts: AutoAdvanceOptions): AutoAdvance => {
  let handle: unknown = null;
  const delay = opts.delayMs ?? AUTO_ADVANCE_MS;
  return {
    pick: (enabled) => {
      if (handle != null) return false;
      opts.onPick();
      if (!enabled) return true;
      handle = opts.timers.set(() => {
        handle = null;
        opts.onAdvance();
      }, delay);
      return true;
    },
    cancel: () => {
      if (handle != null) opts.timers.clear(handle);
      handle = null;
    },
    pending: () => handle != null,
  };
};
