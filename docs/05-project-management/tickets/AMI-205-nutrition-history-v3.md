# AMI-205 — Nutrition history v3 (S54)

**Wave 2** · **Depends:** AMI-202; Stitch s54 approved · Spec `docs/03-engineering/visual-first-r4.md` §4.5

## Scope
1. Per s54: `History` top bar, D/W/M segment, range arrows, chart card led by `AVG / DAY` + number + delta chip, bars coloured by under/over (no legend; `(i)` explains), target line labelled with its number, `Workouts` toggle chip for the minutes line, KPI tiles (`5/7` + day dots, workouts, protein avg), macro bars, meal photo rail (`ALL →`).
2. Cache notice → `Offline` chip. Empty states ≤8 words.

## File ownership (disjoint from other r4 tickets)
`features/history/**` · `app/(tabs)/history.tsx` · `src/content/history.ts` (new)

## Acceptance criteria
- Day, week and month windows render with seeded data. Next is disabled at today. A meal tap opens `MealLogDetailSheet`.
- Bars grow on range change (300 ms); reduced motion is static.
- **Headless iOS only** (Android checks paused): `npm run e2e:ios` (idb) or `xcrun simctl boot` + `xcrun simctl io booted screenshot`. Never automate the host mouse or keyboard. Shut down every simulator you booted when done (`xcrun simctl shutdown <udid>`; the e2e script does this unless `--keep`).
- Screenshots at 390x844 (iPhone 15/16) and iPhone SE in `docs/smoke/ami-205/`, each next to its Stitch `screen.png` (side-by-side PNG), plus one reduced-motion set.
- Word budget: the screen's copy module passes `visual-budget.test.ts` (AMI-202); the screenshot word count is within the budget in `visual-first-r4.md` §2.
- Files ≤300 lines (prefer 250), tokens only (no hex), `sx()`/StyleSheet only, compose `ui/visual/*` parts (no local card restyles). `npm run typecheck -w @mirra/mobile`, lint and existing tests pass.

## Path index
Spec §1 (principles), §2 (budgets), §5 (motion), §6 (Volt); Stitch reference `stitch_mirra_ai_personal_trainer/s15_today` + shipped Today `docs/smoke/ami-164/sbs-today-9.jpg`.
