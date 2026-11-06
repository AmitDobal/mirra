# AMI-206 — Progress, Compare and Goal v3 (S55, S56, S57)

**Wave 2** · **Depends:** AMI-202; Stitch s55–s57 approved · Spec `docs/03-engineering/visual-first-r4.md` §4.6, §4.7

## Scope
1. Progress per s55: title + camera-plus, photo-pair hero with draggable split + date chips + `Compare`, Weight tile (sparkline, delta chip, `+ Log` → `LogWeightSheet`) + Goal tile (→ `/goal`), check-in thumbnail rail (→ `/compare`), `Calories & training` action row. Empty: Volt sm + `No photos yet.` + `Add photo`.
2. Compare per s56: full-bleed split with drag handle (gesture, Reanimated), fact chips (days apart, weight delta when two weigh-ins exist, sessions between), `Share`.
3. Goal per s57: lime hero with % ring, chart without legend text + `InfoButton`, Start / Now / To go tiles, milestone badge rail, `This week` rings, `Log weight`, short disclaimer. Keep restart, edit, statuses, skeleton/error/empty.
4. `GoalTimelineCard` (shared by You) becomes the compact Goal tile/row variant used by s55 and s70.

## File ownership (disjoint from other r4 tickets)
`features/progress/**` · `features/goal/**` · `features/you/GoalTimelineCard.tsx` · `app/(tabs)/progress.tsx`, `app/(tabs)/compare.tsx`, `app/goal.tsx` · `src/content/goal.ts` · `src/content/progress.ts` (new)

## Acceptance criteria
- Add photo, compare drag, share, log weight, restart goal and edit goal work headless.
- Goal statuses (on track / ahead / behind / calibrating / no target) have one screenshot each (seeded or stubbed).
- **Headless iOS only** (Android checks paused): `npm run e2e:ios` (idb) or `xcrun simctl boot` + `xcrun simctl io booted screenshot`. Never automate the host mouse or keyboard. Shut down every simulator you booted when done (`xcrun simctl shutdown <udid>`; the e2e script does this unless `--keep`).
- Screenshots at 390x844 (iPhone 15/16) and iPhone SE in `docs/smoke/ami-206/`, each next to its Stitch `screen.png` (side-by-side PNG), plus one reduced-motion set.
- Word budget: the screen's copy module passes `visual-budget.test.ts` (AMI-202); the screenshot word count is within the budget in `visual-first-r4.md` §2.
- Files ≤300 lines (prefer 250), tokens only (no hex), `sx()`/StyleSheet only, compose `ui/visual/*` parts (no local card restyles). `npm run typecheck -w @mirra/mobile`, lint and existing tests pass.

## Path index
Spec §1 (principles), §2 (budgets), §5 (motion), §6 (Volt); Stitch reference `stitch_mirra_ai_personal_trainer/s15_today` + shipped Today `docs/smoke/ami-164/sbs-today-9.jpg`.
