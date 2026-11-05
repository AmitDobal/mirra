import { create } from "zustand";

import { type VoltGoal, type VoltState, FRAME_MS, VOLT_PRIORITY } from "./volt-machine";

export type VoltSlot = "quiz" | "center" | "hidden";

/** What screens ask the one persistent Volt (`VoltHost`) to do. */
export type VoltStoreState = {
  readonly state: VoltState;
  readonly goal: VoltGoal | null;
  /** Bumped per accepted request so a repeated `cheer` replays. */
  readonly trigger: number;
  readonly look: { x: number; y: number } | null;
  readonly slot: VoltSlot;
  /** Centre spot top fraction override (reflect screens with a figure: 0.18 / 0.14). */
  readonly centerTop: number | null;
  readonly at: number;
  react: (state: VoltState, goal?: VoltGoal | null) => void;
  /** Eyes toward a direction, -1..1 per axis; null hands control back to the clip. */
  lookAt: (pt: { x: number; y: number } | null) => void;
  setSlot: (slot: VoltSlot, centerTop?: number | null) => void;
};

export const useVoltStore = create<VoltStoreState>((set, get) => ({
  state: "idle",
  goal: null,
  trigger: 0,
  look: null,
  slot: "hidden",
  centerTop: null,
  at: -Infinity,
  react: (state, goal = null) => {
    const now = Date.now();
    const cur = get();
    // Two requests in one frame: the higher priority wins (arch §4.2).
    if (now - cur.at < FRAME_MS && VOLT_PRIORITY[state] < VOLT_PRIORITY[cur.state]) return;
    set({ state, goal, trigger: cur.trigger + 1, at: now });
  },
  lookAt: (look) => set({ look }),
  setSlot: (slot, centerTop = null) => set({ slot, centerTop }),
}));

/** Imperative handle for screens and callbacks (`volt.react("cheer", goal)`). */
export const volt = {
  react: (state: VoltState, goal?: VoltGoal | null) => useVoltStore.getState().react(state, goal),
  lookAt: (pt: { x: number; y: number } | null) => useVoltStore.getState().lookAt(pt),
  setSlot: (slot: VoltSlot, centerTop?: number | null) => useVoltStore.getState().setSlot(slot, centerTop),
};
