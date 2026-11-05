/** Pure FlowHeader math (arch onboarding-v3-volt §1.3, Stitch s03c). No RN import. */

/** Fill / resize animation length; Easing.out(cubic) in the component. */
export const FLOW_FILL_MS = 320;

/** Step 1-based index → fill fraction 0..1. Bad totals render empty, never NaN. */
export const flowProgress = (index: number, total: number): number => {
  if (!Number.isFinite(index) || !Number.isFinite(total) || total <= 0) return 0;
  return Math.min(1, Math.max(0, index / total));
};

/** Index clamped into 1..total so a shrinking total never reads "5 of 4". */
export const flowStepLabel = (index: number, total: number): { step: number; total: number } => {
  const safeTotal = Number.isFinite(total) && total > 0 ? Math.round(total) : 1;
  const safeStep = Number.isFinite(index) ? Math.round(index) : 1;
  return { step: Math.min(safeTotal, Math.max(1, safeStep)), total: safeTotal };
};

/** Fill as a CSS-style percent string for the animated width. */
export const fillPercent = (fraction: number): `${number}%` =>
  `${Math.round(Math.min(1, Math.max(0, fraction)) * 10000) / 100}%`;

export type HeaderSectionId = "you" | "training" | "plan";

export const SECTION_LABEL: Record<HeaderSectionId, string> = {
  you: "YOU",
  training: "TRAINING",
  plan: "PLAN",
};

export type SectionInput = { readonly id: HeaderSectionId; readonly size: number; readonly done: number };

export type HeaderSegment = {
  readonly id: HeaderSectionId;
  readonly label: string;
  /** Share of the bar (∝ visible questions in the section), 0..1; segments sum to 1. */
  readonly weight: number;
  /** Lime fill inside the segment, 0..1. */
  readonly fill: number;
  /** Section that holds the current question (lime caps label). */
  readonly active: boolean;
};

/**
 * Three proportional segments. `done` counts the current question, so the active section
 * is the furthest one with progress (the first one before any); empty sections weigh 0.
 */
export const headerSegments = (sections: readonly SectionInput[]): HeaderSegment[] => {
  const total = sections.reduce((n, s) => n + Math.max(0, s.size), 0);
  const current = sections.reduce((at, s, i) => (s.done > 0 ? i : at), 0);
  return sections.map((s, i) => ({
    id: s.id,
    label: SECTION_LABEL[s.id],
    weight: total > 0 ? Math.max(0, s.size) / total : 0,
    fill: s.size > 0 ? Math.min(1, Math.max(0, s.done / s.size)) : 0,
    active: i === current,
  }));
};

/** Screen-reader line: "Question 7 of 20, You" (the count is spoken, never shown). */
export const headerA11yLabel = (index: number, total: number, section: HeaderSectionId): string => {
  const { step, total: n } = flowStepLabel(index, total);
  const name = SECTION_LABEL[section];
  return `Question ${step} of ${n}, ${name.charAt(0)}${name.slice(1).toLowerCase()}`;
};
