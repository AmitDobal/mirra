# AMI-204 — Meal scan + result v3 (S52, S53)

**Wave 2** · **Depends:** AMI-202; Stitch s52, s53 approved · Spec `docs/03-engineering/visual-first-r4.md` §4.4

## Scope
1. `AnalyzingView` per s52: full-bleed photo, corner brackets, one scan line loop (stops on result), one status chip with 2-word statuses, 4 step pips. Drop `Mirra Vision`, `%`, the ingest card and the calibrated line.
2. `ResultView` per s53: photo hero + name + 3-dot confidence chip (`Sure`/`Unsure`/`Guess` from confidence + offline flag), kcal count-up + `% of day` ring, macro tiles, one warning chip → sheet (warnings + fiber/sugar/sodium), `On the plate` rows with gram chips, `+ ADD`, footer `Fix` / `Save meal`.
3. `DescribeView`: title `Describe meal`, placeholder kept, 3 example chips, `Analyze`. `FailView`: bodies ≤8 words in `snap-errors.ts`, buttons unchanged.
4. Keep portion, add-ingredient and fix sheets; low-confidence / offline lines move into `FixSheet` (one line).

## File ownership (disjoint from other r4 tickets)
`features/fuel/snap/**` (incl. `snap-errors.ts`) · `app/(tabs)/meal-snap.tsx`

## Acceptance criteria
- Camera, gallery and describe paths reach the result and save on the heuristic AI provider; the fail view is shown via a forced error.
- Screenshot set includes analyzing, result, `Guess` confidence, and fail.
- **Headless iOS only** (Android checks paused): `npm run e2e:ios` (idb) or `xcrun simctl boot` + `xcrun simctl io booted screenshot`. Never automate the host mouse or keyboard. Shut down every simulator you booted when done (`xcrun simctl shutdown <udid>`; the e2e script does this unless `--keep`).
- Screenshots at 390x844 (iPhone 15/16) and iPhone SE in `docs/smoke/ami-204/`, each next to its Stitch `screen.png` (side-by-side PNG), plus one reduced-motion set.
- Word budget: the screen's copy module passes `visual-budget.test.ts` (AMI-202); the screenshot word count is within the budget in `visual-first-r4.md` §2.
- Files ≤300 lines (prefer 250), tokens only (no hex), `sx()`/StyleSheet only, compose `ui/visual/*` parts (no local card restyles). `npm run typecheck -w @mirra/mobile`, lint and existing tests pass.

## Path index
Spec §1 (principles), §2 (budgets), §5 (motion), §6 (Volt); Stitch reference `stitch_mirra_ai_personal_trainer/s15_today` + shipped Today `docs/smoke/ami-164/sbs-today-9.jpg`.
