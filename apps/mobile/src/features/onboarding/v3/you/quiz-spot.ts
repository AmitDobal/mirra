import { create } from "zustand";

/** Measured quiz-spot top (window pt) reported by `VoltSlot`; null until the first quiz screen. */
export const useQuizSpot = create<{ top: number | null; setTop: (top: number) => void }>((set, get) => ({
  top: null,
  setTop: (top) => {
    const cur = get().top;
    if (cur === null || Math.abs(cur - top) > 0.5) set({ top });
  },
}));
