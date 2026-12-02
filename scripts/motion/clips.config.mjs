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

// Volt brand clips (docs/03-engineering/onboarding-v3-volt.md §4.5, §5): 720 px,
// on the screen canvas (`surface`). Volt is drawn from motion/volt/volt-spec.json.
// Every other Volt state (idle, cheer, nudge, goal flavors) is live in the app;
// their HyperFrames sources (motion/volt-{idle,cheer,nudge,goal}) stay as
// previews of the spec and are not rendered or shipped.
const volt = (id, h, seconds, loop, budgetKB, crf = 18) => ({
  id,
  project: id,
  w: 720,
  h,
  seconds,
  loop,
  crf,
  budgetKB,
  ...SLOT.canvas,
});

// Retired with onboarding v3 (AMI-197): splash-sting, welcome-hero, goal-*, generating-blueprint.
// Their HyperFrames sources stay under motion/ for reference; they are not rendered or shipped.
/** @type {Array<{id:string,project:string,variables?:Record<string,string>,w:number,h:number,seconds:number,loop:boolean,crf:number,budgetKB:number,bgToken:string,cssToken:string}>} */
export const CLIPS = [
  { id: "tier-sweep", project: "tier-sweep", w: 720, h: 528, seconds: 1.5, loop: false, crf: 16, budgetKB: 180, ...SLOT.card },
  volt("volt-splash", 720, 2.2, false, 120),
  volt("volt-welcome", 624, 4, true, 300),
  volt("volt-think", 720, 3, true, 250),
  volt("volt-celebrate", 720, 1.6, false, 150),
];
