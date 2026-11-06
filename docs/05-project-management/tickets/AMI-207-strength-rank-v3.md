# AMI-207 — Strength map, muscle sheet, tier ladder, Kinetic Rank v3 (S58–S61)

**Wave 2** · **Depends:** AMI-202; Stitch s58–s61 approved; PM decision D1 · Spec `docs/03-engineering/visual-first-r4.md` §4.8, §4.9

## Scope
1. Strength map per s58: overall badge in a progress ring + `62% → Silver I`, larger `AnatomyPair` (consume only), 2×3 muscle badge grid (replaces `MuscleGroupList`), ladder icon → `/strength-ladder`. Keep the add-weight unlock state.
2. Muscle sheet per s59: `TO <next>` bar, lime `NEXT` card, lifts with photo thumbs, one footnote.
3. Ladder per s60: one line, division legend drawn with badges, vertical badge track with `You` row. Tier rules → `InfoButton`.
4. Rank per s61: streak ring (flame, number), current tier + chip, 5-node path with days, next-perk row (tap → blurb sheet), `Train today`. Optional `volt-celebrate` clip once per new tier unlock (spec §5).
5. D1: if approved, the `volt` tier displays as `Surge` (labels in `content/rank.ts` only; ids unchanged; update `rank-meta.test.ts`).

## File ownership (disjoint from other r4 tickets)
`features/strength/**` · `features/rank/**` · `features/strength-ui/**` · `app/strength.tsx`, `app/strength-ladder.tsx`, `app/kinetic-rank.tsx` · `src/content/strength.ts`, `src/content/rank.ts` · **not** `features/anatomy/**` (AMI-201)

## Acceptance criteria
- Muscle tap opens the sheet; retry/skeleton states shown; share works.
- Badge colours match DESIGN.md tier tokens; the ring fill is reduced-motion safe.
- **Headless iOS only** (Android checks paused): `npm run e2e:ios` (idb) or `xcrun simctl boot` + `xcrun simctl io booted screenshot`. Never automate the host mouse or keyboard. Shut down every simulator you booted when done (`xcrun simctl shutdown <udid>`; the e2e script does this unless `--keep`).
- Screenshots at 390x844 (iPhone 15/16) and iPhone SE in `docs/smoke/ami-207/`, each next to its Stitch `screen.png` (side-by-side PNG), plus one reduced-motion set.
- Word budget: the screen's copy module passes `visual-budget.test.ts` (AMI-202); the screenshot word count is within the budget in `visual-first-r4.md` §2.
- Files ≤300 lines (prefer 250), tokens only (no hex), `sx()`/StyleSheet only, compose `ui/visual/*` parts (no local card restyles). `npm run typecheck -w @mirra/mobile`, lint and existing tests pass.

## Path index
Spec §1 (principles), §2 (budgets), §5 (motion), §6 (Volt); Stitch reference `stitch_mirra_ai_personal_trainer/s15_today` + shipped Today `docs/smoke/ami-164/sbs-today-9.jpg`.
