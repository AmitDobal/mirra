/**
 * `normalizeForSubmit` (AMI-186, arch §2.6): what `toOnboardingBody` may send for the
 * flow-dependent fields. Defense in depth on top of the store's `pruneHidden`.
 */
import type {
  FocusAreaId,
  OnboardingAnswers,
  PaceId,
  PhysiqueId,
  StrengthBaselineRow,
} from "../types";
import { ctxFromAnswers } from "./flow-ctx";
import { allowedPace, TARGET_DIRECTION } from "./flow-defaults";
import { isStepVisible } from "./resolve-flow";
import { MAX_FOCUS_AREAS } from "./variants";

export type NormalizedFlowFields = {
  goalWeightKg: number | null;
  pace: PaceId | null;
  physiqueTarget: PhysiqueId | null;
  focusAreas: FocusAreaId[] | null;
  cycleAware: boolean | null;
  strengthBaseline: StrengthBaselineRow[] | null;
  mirrorMediaId: string | null;
};

const validBaseline = (rows: readonly StrengthBaselineRow[]): StrengthBaselineRow[] =>
  rows
    .filter((r) => r.weightKg > 0 && r.weightKg <= 500 && Number.isInteger(r.reps) && r.reps >= 1 && r.reps <= 20)
    .slice(0, 4);

/**
 * - hidden target → `goalWeightKg: null, pace: null`; hold (recomp) → `pace: null`
 * - minors never send `pace: "aggressive"` (v3: the pace step is hidden for them; steady is sent)
 * - hidden baseline → null; hidden physique → physique + focus null
 * - `cycleAware` only when sex = female (else null); hidden mirror → no media id
 */
export const normalizeForSubmit = (a: OnboardingAnswers): NormalizedFlowFields => {
  const ctx = ctxFromAnswers(a);
  const showTarget = isStepVisible("target", a);
  const hold = TARGET_DIRECTION[ctx.goal] === "hold";
  const showPhysique = isStepVisible("physique", a);
  const baseline =
    isStepVisible("strength-baseline", a) && a.strengthBaseline ? validBaseline(a.strengthBaseline) : [];
  const focus = isStepVisible("focus", a) ? a.focusAreas.slice(0, MAX_FOCUS_AREAS) : [];

  return {
    goalWeightKg: showTarget ? a.goalWeightKg : null,
    pace: showTarget && !hold ? allowedPace(ctx, a.pace) : null,
    physiqueTarget: showPhysique ? a.physiqueTarget : null,
    focusAreas: focus.length ? focus : null,
    cycleAware: ctx.sex === "female" ? a.cycleAware : null,
    strengthBaseline: baseline.length ? baseline : null,
    mirrorMediaId: isStepVisible("mirror", a) ? a.mirrorMediaId : null,
  };
};
