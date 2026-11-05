// Clip table for scripts/motion/render.mjs. Sizes, lengths and budgets follow
// docs/03-engineering/onboarding-v2-motion.md §4.3. One row per shipped clip.
//
// bgToken is the mobile theme colour key (apps/mobile/src/theme/tokens.ts) of
// the slot the clip sits on; cssToken is the same colour in motion/_shared/kinetic.css.

export const FPS = 30;
export const TOTAL_BUDGET_BYTES = 2_500_000; // clips + posters
export const POSTER_BUDGET_BYTES = 35 * 1024;
export const SEAM_SSIM_MIN = 0.98;
export const CORNER_TOLERANCE = 2;

const SLOT = {
  canvas: { bgToken: "surface", cssToken: "surface" },
  card: { bgToken: "surfaceContainerLow", cssToken: "surface-container-low" },
};

const goal = (goalId, crf) => ({
  id: `goal-${goalId}`,
  project: "goal-tiles",
  variables: { goal: goalId },
  w: 720,
  h: 336,
  seconds: 4,
  loop: true,
  crf,
  budgetKB: 160,
  ...SLOT.card,
});

// Volt coach character (motion/volt/volt-spec.json). Character clips are 384 px
// square (about 180 pt at the ~2x clip scale above; 384 keeps H.264 on 16 px
// macroblocks) on the screen canvas. volt-form takes the 240 pt splash slot (720 px).
const volt = (id, seconds, loop, budgetKB = 90, extra = {}) => ({
  id,
  project: id,
  w: 384,
  h: 384,
  seconds,
  loop,
  crf: 18,
  budgetKB,
  ...SLOT.canvas,
  ...extra,
});

const voltGoal = (goalId) => ({
  ...volt(`volt-goal-${goalId}`, 1.4, false),
  project: "volt-goal",
  variables: { goal: goalId },
});

/** @type {Array<{id:string,project:string,variables?:Record<string,string>,w:number,h:number,seconds:number,loop:boolean,crf:number,budgetKB:number,bgToken:string,cssToken:string}>} */
export const CLIPS = [
  { id: "splash-sting", project: "splash-sting", w: 720, h: 720, seconds: 1.8, loop: false, crf: 16, budgetKB: 150, ...SLOT.canvas },
  { id: "welcome-hero", project: "welcome-hero", w: 720, h: 576, seconds: 6, loop: true, crf: 27, budgetKB: 450, ...SLOT.card },
  goal("lose-fat", 18),
  goal("build-muscle", 18),
  goal("recomp", 18),
  goal("strength", 18),
  goal("consistency", 18),
  { id: "generating-blueprint", project: "generating-blueprint", w: 720, h: 720, seconds: 6, loop: true, crf: 18, budgetKB: 400, ...SLOT.card },
  { id: "tier-sweep", project: "tier-sweep", w: 720, h: 528, seconds: 1.5, loop: false, crf: 16, budgetKB: 180, ...SLOT.card },
  volt("volt-form", 2.2, false, 150, { w: 720, h: 720 }),
  volt("volt-idle", 4, true),
  volt("volt-cheer", 1.2, false),
  volt("volt-think", 3, true),
  volt("volt-celebrate", 1.6, false),
  volt("volt-nudge", 1, false),
  voltGoal("lose-fat"),
  voltGoal("build-muscle"),
  voltGoal("recomp"),
  voltGoal("strength"),
  voltGoal("consistency"),
];
