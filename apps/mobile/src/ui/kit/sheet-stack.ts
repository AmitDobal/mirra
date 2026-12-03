/**
 * AMI-231: iOS shows one modal at a time. A modal presented while another is on screen, or
 * still sliding out, is dropped: the Pro / "activating" sheet never appeared when an AI call
 * failed inside Chef (MealDetailSheet) or right after the food-prefs sheet closed.
 *
 * Every mounted kit `Sheet` registers here. `presentAfterSheets(present)` closes the visible
 * ones (same as tapping X) and calls `present` once all have unmounted, plus a short settle for
 * the native dismissal. No React Native imports: unit-tested in node.
 */
export type SheetEntry = { readonly close: () => void; readonly isVisible: () => boolean };

type Timers = {
  readonly set: (fn: () => void, ms: number) => unknown;
  readonly clear: (handle: unknown) => void;
};

/** After the last sheet unmounts (its slide-out already ran), wait this long for UIKit. */
export const SHEET_SETTLE_MS = 60;
/** Never lose a gate: present anyway if a sheet does not close (e.g. its onClose is a no-op). */
export const SHEET_MAX_WAIT_MS = 1500;

export const createSheetStack = (
  timers: Timers = {
    set: (fn, ms) => setTimeout(fn, ms),
    clear: (h) => clearTimeout(h as ReturnType<typeof setTimeout>),
  },
) => {
  const open = new Set<SheetEntry>();
  let pending: (() => void) | null = null;
  let settle: unknown = null;
  let fallback: unknown = null;

  const fire = () => {
    if (settle !== null) timers.clear(settle);
    if (fallback !== null) timers.clear(fallback);
    settle = null;
    fallback = null;
    const run = pending;
    pending = null;
    run?.();
  };

  const scheduleSettle = () => {
    if (settle === null) settle = timers.set(fire, SHEET_SETTLE_MS);
  };

  return {
    /** Called by `Sheet` while mounted. Returns the release for unmount. */
    register: (entry: SheetEntry): (() => void) => {
      open.add(entry);
      return () => {
        open.delete(entry);
        if (open.size === 0 && pending) scheduleSettle();
      };
    },
    /** Present a root-level modal (AI gate) safely from anywhere, including inside a sheet. */
    presentAfterSheets: (present: () => void): void => {
      if (open.size === 0 && !pending) {
        present();
        return;
      }
      pending = present; // the latest request wins
      if (open.size === 0) {
        scheduleSettle();
        return;
      }
      for (const entry of [...open]) if (entry.isVisible()) entry.close();
      if (fallback === null) fallback = timers.set(fire, SHEET_MAX_WAIT_MS);
    },
    /** Mounted sheets (visible or sliding out). */
    count: (): number => open.size,
  };
};

/** The app-wide stack used by `Sheet` and the AI gate. */
export const sheetStack = createSheetStack();
