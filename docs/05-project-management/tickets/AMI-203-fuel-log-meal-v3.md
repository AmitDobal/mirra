# AMI-203 — Fuel tab + Log meal v3 (S50, S51)

**Wave 2** · **Depends:** AMI-202; Stitch s50, s51 approved · Spec `docs/03-engineering/visual-first-r4.md` §4.2, §4.3

## Scope
1. Rebuild Fuel per s50: lime hero (kcal left, ring, `Snap meal` / `Log`), 3 macro tiles, plan header with `n/m` chip + 3 icon buttons, meal plan photo rail, water action row (11 pips, `+250`, long-press `+500`), `Logged` list.
2. Keep every action listed in spec §4.2 (generate plan → empty-rail lime card, rebalance chip, swap/chef/delete via long-press menu + `MealDetailSheet`, tip pill, edit/delete logged meals, `?section=plan`). Empty meals: Volt sm + `No meals yet.` + `Snap one`.
3. Log meal per s51: slot icon chips, three tiles (Snap / Photo / Describe → `/meal-snap?mode=…`), `OR TYPE IT`, kcal + protein big steppers, photo quick-add chips, `Save meal` with check pop.
4. Trim `MealDetailSheet`, `ChefChat`, `DietPrefsSheet`, `MealLogDetailSheet` copy to the §3 rules (no layout change).
5. Move Fuel strings to `src/content/fuel.ts` and register it with the budget test.

## File ownership (disjoint from other r4 tickets)
`features/fuel/*.tsx` (not `snap/**`) · `features/fuel/parts/**` (new) · `src/content/fuel.ts` (new) · `app/(tabs)/fuel.tsx`, `app/(tabs)/log-meal.tsx` · `src/content/copy.ts` (remove only Fuel keys; append-only otherwise)

## Acceptance criteria
- Snap / Log / Describe / History / plan actions / water / edit+delete all work in the headless run (extend `smoke-core` locally or the AMI-215 flow).
- Count-up and ring fill run once per day; reduced motion shows final values.
- **Headless iOS only** (Android checks paused): `npm run e2e:ios` (idb) or `xcrun simctl boot` + `xcrun simctl io booted screenshot`. Never automate the host mouse or keyboard. Shut down every simulator you booted when done (`xcrun simctl shutdown <udid>`; the e2e script does this unless `--keep`).
- Screenshots at 390x844 (iPhone 15/16) and iPhone SE in `docs/smoke/ami-203/`, each next to its Stitch `screen.png` (side-by-side PNG), plus one reduced-motion set.
- Word budget: the screen's copy module passes `visual-budget.test.ts` (AMI-202); the screenshot word count is within the budget in `visual-first-r4.md` §2.
- Files ≤300 lines (prefer 250), tokens only (no hex), `sx()`/StyleSheet only, compose `ui/visual/*` parts (no local card restyles). `npm run typecheck -w @mirra/mobile`, lint and existing tests pass.

## Path index
Spec §1 (principles), §2 (budgets), §5 (motion), §6 (Volt); Stitch reference `stitch_mirra_ai_personal_trainer/s15_today` + shipped Today `docs/smoke/ami-164/sbs-today-9.jpg`.
