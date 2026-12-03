/**
 * Volt on the quiz (r5 spec §7.3): he thinks while the user chooses and cheers for a beat
 * when an answer lands or a new section starts. One store, so the shared `QuizScreen` row
 * and the auto-advance hook drive the same Volt. Pure state (no RN import): the kit
 * `<Volt>` owns the motion and stands still under reduced motion.
 */
import { create } from "zustand";

/** How long a cheer holds before Volt goes back to thinking. */
export const QUIZ_CHEER_MS = 600;

export type QuizVoltReaction = "cheer" | "celebrate" | "think";

type QuizVoltState = { readonly pose: QuizVoltReaction; readonly bump: number };

export const useQuizVoltStore = create<QuizVoltState>(() => ({ pose: "think", bump: 0 }));

type Timers = {
  readonly set: (fn: () => void, ms: number) => unknown;
  readonly clear: (handle: unknown) => void;
};

const REAL: Timers = {
  set: (fn, ms) => setTimeout(fn, ms),
  clear: (h) => clearTimeout(h as ReturnType<typeof setTimeout>),
};

/** Built with injected timers so `node --test` covers the rules. */
export const createQuizVolt = (timers: Timers = REAL) => {
  let handle: unknown = null;
  const clear = () => {
    if (handle != null) timers.clear(handle);
    handle = null;
  };
  return {
    /** Play a reaction. A cheer on top of a cheer hops again; nothing queues. */
    react: (reaction: QuizVoltReaction = "cheer"): void => {
      clear();
      useQuizVoltStore.setState((s) => ({ pose: reaction, bump: reaction === "think" ? s.bump : s.bump + 1 }));
      if (reaction === "think") return;
      handle = timers.set(() => {
        handle = null;
        useQuizVoltStore.setState({ pose: "think" });
      }, QUIZ_CHEER_MS);
    },
    /** A question arrived: back to thinking at once (focus change, back navigation). */
    settle: (): void => {
      clear();
      if (useQuizVoltStore.getState().pose !== "think") useQuizVoltStore.setState({ pose: "think" });
    },
  };
};

export const quizVolt = createQuizVolt();
