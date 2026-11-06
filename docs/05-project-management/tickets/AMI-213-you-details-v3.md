# AMI-213 — You tab + personal details v3 (S70, S71)

**Wave 2** · **Depends:** AMI-202, AMI-206 (`GoalTimelineCard` variant); Stitch s70, s71 approved · Spec `docs/03-engineering/visual-first-r4.md` §4.17

## Scope
1. You per s70: profile card with body chips (→ details), goal row, Rank + Strength tiles, credits ring tile (tap → existing refresh/limit sheet), trainer face row (select + voice preview), plan row (→ `/coach`), one icon settings card (location chip sheet, alerts + reminder prefs, daily cue, subscription sheet with linked accounts, Apple Health `Soon`, privacy & terms sheet with delete account at the bottom, sign out). Rebuild prompt = lime action row when settings changed. Remove the disabled adaptive-rebuild row (D3).
2. Details per s71: 2-column value tiles opening the existing editors, units toggle, `About your days`.

## File ownership (disjoint from other r4 tickets)
`features/you/**` except `GoalTimelineCard.tsx` · `app/(tabs)/you.tsx` · `src/content/profile.ts` · reads `features/trainer/**`

## Acceptance criteria
- Every editor saves; sign out and delete (double confirm) still work; subscription opens store/paywall.
- `smoke-core` profile step passes with updated selectors.
- **Headless iOS only** (Android checks paused): `npm run e2e:ios` (idb) or `xcrun simctl boot` + `xcrun simctl io booted screenshot`. Never automate the host mouse or keyboard. Shut down every simulator you booted when done (`xcrun simctl shutdown <udid>`; the e2e script does this unless `--keep`).
- Screenshots at 390x844 (iPhone 15/16) and iPhone SE in `docs/smoke/ami-213/`, each next to its Stitch `screen.png` (side-by-side PNG), plus one reduced-motion set.
- Word budget: the screen's copy module passes `visual-budget.test.ts` (AMI-202); the screenshot word count is within the budget in `visual-first-r4.md` §2.
- Files ≤300 lines (prefer 250), tokens only (no hex), `sx()`/StyleSheet only, compose `ui/visual/*` parts (no local card restyles). `npm run typecheck -w @mirra/mobile`, lint and existing tests pass.

## Path index
Spec §1 (principles), §2 (budgets), §5 (motion), §6 (Volt); Stitch reference `stitch_mirra_ai_personal_trainer/s15_today` + shipped Today `docs/smoke/ami-164/sbs-today-9.jpg`.
