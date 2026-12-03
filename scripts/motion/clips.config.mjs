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

// Retired with onboarding v3 (AMI-197): splash-sting, welcome-hero, goal-*, generating-blueprint.
// Retired with the r5 revamp (AMI-230): volt-splash, volt-welcome, volt-think, volt-celebrate. The app
// draws Volt from `apps/mobile/assets/volt/*.webp` (`<Volt pose />`), so no Volt clip ships.
// Their HyperFrames sources stay under motion/ for reference; they are not rendered or shipped.
/** @type {Array<{id:string,project:string,variables?:Record<string,string>,w:number,h:number,seconds:number,loop:boolean,crf:number,budgetKB:number,bgToken:string,cssToken:string}>} */
export const CLIPS = [
  { id: "tier-sweep", project: "tier-sweep", w: 720, h: 528, seconds: 1.5, loop: false, crf: 16, budgetKB: 180, ...SLOT.card },
];
