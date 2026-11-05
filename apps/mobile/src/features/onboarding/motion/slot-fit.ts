/**
 * Motion slot sizing (AMI-190). Pure. Stitch frames are 390 × ~890 pt, taller than real
 * phones, so a slot takes its Stitch size when it fits and shrinks (down to `min`) so the
 * rest of the screen stays above the fold; below `min` the screen scrolls.
 */
export const fitSlot = (
  available: number,
  chrome: number,
  { min, max }: { readonly min: number; readonly max: number },
): number => Math.round(Math.max(min, Math.min(max, available - chrome)));

/** S02d: everything on welcome except the hero slot (pt), measured on device. */
export const WELCOME_CHROME = 592;
export const WELCOME_SLOT = { min: 168, max: 224 } as const;

/** S11b: everything on generating except the blueprint slot (pt). */
export const GENERATING_CHROME = 330;
export const GENERATING_SLOT = { min: 200, max: 350 } as const;
