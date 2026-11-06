# AMI-202 — Visual-first primitives, micro-motion, word budgets, Today fixes

**Wave 1** · **Depends:** none · Spec `docs/03-engineering/visual-first-r4.md` §1, §4.1, §5

## Scope
1. `src/ui/visual/`: `HeroCard` (lime, chip, headline, sub, primary + secondary CTA, right slot), `StatTile` (caps label, number, unit, optional thumb/icon, 4 pt bar), `RailCard`, `ActionRow`, `RingStat` (SVG ring, number inside), `PhotoThumb`, `IconTile` (tinted square + icon), `CountUpText`, `StepPips`, `InfoButton` (`(i)` → one-sentence sheet). Extract from Today's `TodayHeroCard` / `TwinTargetCards` / `ExerciseTeaserRow` / `FuelPhotoRow`; Today then imports them, with pixel-identical output.
2. `src/ui/motion/micro.ts`: `usePressScale`, `useFillOnMount`, `useCountUp`, `useDigitRoll`, `useCheckPop`, `useSelectSpring`; all honour `use-reduced-motion` and the timings in spec §5. `use-reduced-motion` also returns true when the dev-only `EXPO_PUBLIC_FORCE_REDUCED_MOTION=1` is set (for headless screenshot runs).
3. `src/content/visual-budget.ts` (budgets per screen, counter re-used from `content/onboarding-v3/budget.ts`) + `visual-budget.test.ts`, which later tickets register their copy modules with.
4. Today fixes (§4.1): map the split id (`full` → `Full body`) or hide the sub; `WHY? AI RATIONALE` → `InfoButton`.

## File ownership (disjoint from other r4 tickets)
`src/ui/visual/**` (new) · `src/ui/motion/micro.ts` (new) · `src/ui/motion/use-reduced-motion.ts` (env flag only) · `src/ui/index.ts` (append exports) · `src/content/visual-budget.ts` + test (new) · `features/today/{TodayHeroCard,TwinTargetCards,ExerciseTeaserRow,FuelPhotoRow}.tsx`

## Acceptance criteria
- Today before/after screenshots are identical except for the two fixes.
- A dev preview (`app/dev/motion.tsx` gets one `Visual` tab) shows every primitive in default and reduced motion.
- Unit tests cover `CountUpText` final value, `RingStat` clamp, and budget counting.
- **Headless iOS only** (Android checks paused): `npm run e2e:ios` (idb) or `xcrun simctl boot` + `xcrun simctl io booted screenshot`. Never automate the host mouse or keyboard. Shut down every simulator you booted when done (`xcrun simctl shutdown <udid>`; the e2e script does this unless `--keep`).
- Screenshots at 390x844 (iPhone 15/16) and iPhone SE in `docs/smoke/ami-202/`, each next to its Stitch `screen.png` (side-by-side PNG), plus one reduced-motion set.
- Word budget: the screen's copy module passes `visual-budget.test.ts` (AMI-202); the screenshot word count is within the budget in `visual-first-r4.md` §2.
- Files ≤300 lines (prefer 250), tokens only (no hex), `sx()`/StyleSheet only, compose `ui/visual/*` parts (no local card restyles). `npm run typecheck -w @mirra/mobile`, lint and existing tests pass.

## Path index
Spec §1 (principles), §2 (budgets), §5 (motion), §6 (Volt); Stitch reference `stitch_mirra_ai_personal_trainer/s15_today` + shipped Today `docs/smoke/ami-164/sbs-today-9.jpg`.
