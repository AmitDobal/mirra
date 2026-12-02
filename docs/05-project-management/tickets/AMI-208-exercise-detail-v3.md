# AMI-208 — Exercise detail v3 (S62)

**Wave 2b** · **Depends:** AMI-202; **AMI-200 merged**; Stitch s62 approved · Spec `docs/03-engineering/visual-first-r4.md` §4.10

## Scope
1. Per s62: name + chips on the hero photo, four-number prescription strip, anatomy card with a % legend (replaces `MuscleBars`), tier row with bar, `How to` rail of three ≤6-word step cards (coach cue → `InfoButton` or step sub), dock `Swap` / `Start lift` (in session) or `Add to session`.
2. Rebase on AMI-200 first. If AMI-200 changed any file listed below, coordinate in the PR description; do not edit hub files.

## File ownership (disjoint from other r4 tickets)
`features/exercise/{ExerciseDetailScreen,DetailHero,DetailParts,ExerciseAnatomySection,ExerciseTierCard,AltCard}.tsx` · `app/(tabs)/exercise-detail.tsx` · exercise-detail strings in `src/content/exercise-detail.ts` (new)

## Acceptance criteria
- Library and in-session docks both work; SwapAddSheet still swaps; not-found state shown.
- Step text comes from the catalog, trimmed to ≤6 words by a pure helper with a unit test.
- **Headless iOS only** (Android checks paused): `npm run e2e:ios` (idb) or `xcrun simctl boot` + `xcrun simctl io booted screenshot`. Never automate the host mouse or keyboard. Shut down every simulator you booted when done (`xcrun simctl shutdown <udid>`; the e2e script does this unless `--keep`).
- Screenshots at 390x844 (iPhone 15/16) and iPhone SE in `docs/smoke/ami-208/`, each next to its Stitch `screen.png` (side-by-side PNG), plus one reduced-motion set.
- Word budget: the screen's copy module passes `visual-budget.test.ts` (AMI-202); the screenshot word count is within the budget in `visual-first-r4.md` §2.
- Files ≤300 lines (prefer 250), tokens only (no hex), `sx()`/StyleSheet only, compose `ui/visual/*` parts (no local card restyles). `npm run typecheck -w @mirra/mobile`, lint and existing tests pass.

## Path index
Spec §1 (principles), §2 (budgets), §5 (motion), §6 (Volt); Stitch reference `stitch_mirra_ai_personal_trainer/s15_today` + shipped Today `docs/smoke/ami-164/sbs-today-9.jpg`.
