/**
 * Fixed Volt spots (arch onboarding-v3-volt §4.3), pure so hosts and tests share them.
 * Rects are the BODY rect in window pt; the host maps them onto its box.
 */
import { VOLT_SIZES, voltBodyFrame, voltBox } from "./volt-geometry";
import type { VoltSlot } from "./volt-store";

/** Quiz spot: 20 pt from the left edge; bubble starts 12 pt right of the body. */
export const VOLT_QUIZ_LEFT = 20;
export const VOLT_BUBBLE_GAP = 12;
/** Centre spot top as a fraction of window height (reflect screens may pass 0.18 / 0.14). */
export const VOLT_CENTER_TOP = 0.22;

const md = voltBodyFrame(VOLT_SIZES.md);

/** Left inset for a quiz bubble so it starts 12 pt right of Volt (Stitch s03c). */
export const VOLT_BUBBLE_INSET = Math.round(VOLT_QUIZ_LEFT + md.width + VOLT_BUBBLE_GAP);

export type SpotInput = {
  readonly slot: VoltSlot;
  readonly window: { width: number; height: number };
  /** Quiz spot top (header bottom + 20 pt). */
  readonly quizTop: number;
  /** Centre spot top fraction, default 0.22. */
  readonly centerTop?: number | null;
};

/** Transform for a host box rendered at `lg`: translate + scale (about the box centre). */
export const voltSpot = ({ slot, window, quizTop, centerTop }: SpotInput) => {
  const bodyH = slot === "quiz" ? VOLT_SIZES.md : VOLT_SIZES.lg;
  const s = bodyH / VOLT_SIZES.lg;
  const lg = voltBodyFrame(VOLT_SIZES.lg);
  const box = voltBox(VOLT_SIZES.lg);
  const bodyW = lg.width * s;
  const left = slot === "quiz" ? VOLT_QUIZ_LEFT : (window.width - bodyW) / 2;
  const top = slot === "quiz" ? quizTop : window.height * (centerTop ?? VOLT_CENTER_TOP);
  // Box top-left so the scaled body lands on (left, top); RN scales about the centre.
  const c = (box / 2) * (1 - s);
  return { x: left - lg.left * s - c, y: top - lg.top * s - c, scale: s, box };
};
