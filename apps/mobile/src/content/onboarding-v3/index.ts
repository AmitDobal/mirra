/**
 * Onboarding v3 copy, one home for every screen string (AMI-194, arch v3 §2, §3, §6).
 * `auditScreens()` lists every screen key with its counted copy for `copy-budget.test.ts`.
 */
import { brandCopy } from "./brand";
import type { ReflectCopy, ScreenCopy } from "./budget";
import { commitScreensForAudit } from "./commit";
import { planCopy } from "./plan";
import { reflectLinesForAudit } from "./reflect";
import { trainingCopy } from "./training";
import { targetHoldCopy, youCopy } from "./you";

export { brandCopy, generatingStatus } from "./brand";
export { MAX_OPTION_WORDS, MAX_SCREEN_WORDS, countWords, reflectWords, screenWords } from "./budget";
export type { ReflectCopy, ScreenCopy } from "./budget";
export { commitButtons, commitLine, timelineBubble, TIMELINE_MODES } from "./commit";
export { planCopy } from "./plan";
export { reflectCopy } from "./reflect";
export { daysPicked, lifestylePhrase, trainingCopy } from "./training";
export { targetHoldCopy, youCopy } from "./you";

/** Sticky CTA label on multi-pick / numeric steps (and auto steps with a screen reader on). */
export const QUIZ_NEXT = "Next";

const prefixed = (prefix: string, screens: Record<string, ScreenCopy>): Record<string, ScreenCopy> =>
  Object.fromEntries(Object.entries(screens).map(([k, v]) => [`${prefix}.${k}`, v]));

/** Every quiz / brand / timeline screen (variants filled with sample values). */
export const auditScreens = (): Record<string, ScreenCopy> => ({
  ...prefixed("brand", brandCopy),
  ...prefixed("you", youCopy),
  "you.targetHold": targetHoldCopy("158 lb"),
  ...prefixed("training", trainingCopy),
  ...prefixed("plan", planCopy),
  ...commitScreensForAudit(),
});

/** Every give-back line. */
export const auditReflect = (): Record<string, ReflectCopy> => reflectLinesForAudit();
