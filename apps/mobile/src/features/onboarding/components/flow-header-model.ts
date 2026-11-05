/** Pure FlowHeader math (arch onboarding-v2-motion §5). No RN import. */

/** Fill animation length; Easing.out(cubic) in the component. */
export const FLOW_FILL_MS = 320;

/** Step 1-based index → fill fraction 0..1. Bad totals render empty, never NaN. */
export const flowProgress = (index: number, total: number): number => {
  if (!Number.isFinite(index) || !Number.isFinite(total) || total <= 0) return 0;
  return Math.min(1, Math.max(0, index / total));
};

/** Pill numbers: index clamped into 1..total so a shrinking total never shows "5 / 4". */
export const flowStepLabel = (index: number, total: number): { step: number; total: number } => {
  const safeTotal = Number.isFinite(total) && total > 0 ? Math.round(total) : 1;
  const safeStep = Number.isFinite(index) ? Math.round(index) : 1;
  return { step: Math.min(safeTotal, Math.max(1, safeStep)), total: safeTotal };
};

/** Fill as a CSS-style percent string for the animated width. */
export const fillPercent = (fraction: number): `${number}%` =>
  `${Math.round(Math.min(1, Math.max(0, fraction)) * 10000) / 100}%`;
