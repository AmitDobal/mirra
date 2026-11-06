# AMI-209 — Live workout HUD + Workout complete v3 (S63, S64)

**Wave 2** · **Depends:** AMI-202; Stitch s63, s64 approved · Spec `docs/03-engineering/visual-first-r4.md` §4.11, §4.12

## Scope
1. Live per s63: exercise segment pips, time + kcal chips, exercise card, rest ring centrepiece (counts down, `REST` → `GO`), set circles (tap a done circle to edit), big kg/reps steppers (hold-repeat + typed entry), `Log set n` 64 pt with check pop, icon actions Swap / Skip / Finish. Keep pause, resume-to-log, close, units (kg/lb, per hand / added).
2. Complete per s64: check pop + `{Day} done`, three numbers, tier-up badges with `tier-sweep` behind the first, 10-segment RPE bar + number + label (`InfoButton` for the scale), chips (recovery, next session), `Done`. Remove the static intensity curve (D2).

## File ownership (disjoint from other r4 tickets)
`features/workout/**` · `app/workout/**`

## Acceptance criteria
- `smoke-core` still passes (log a set, complete, RPE save) with updated selectors.
- Rest ring keeps time across background/foreground; reduced motion shows the poster for `tier-sweep`.
- **Headless iOS only** (Android checks paused): `npm run e2e:ios` (idb) or `xcrun simctl boot` + `xcrun simctl io booted screenshot`. Never automate the host mouse or keyboard. Shut down every simulator you booted when done (`xcrun simctl shutdown <udid>`; the e2e script does this unless `--keep`).
- Screenshots at 390x844 (iPhone 15/16) and iPhone SE in `docs/smoke/ami-209/`, each next to its Stitch `screen.png` (side-by-side PNG), plus one reduced-motion set.
- Word budget: the screen's copy module passes `visual-budget.test.ts` (AMI-202); the screenshot word count is within the budget in `visual-first-r4.md` §2.
- Files ≤300 lines (prefer 250), tokens only (no hex), `sx()`/StyleSheet only, compose `ui/visual/*` parts (no local card restyles). `npm run typecheck -w @mirra/mobile`, lint and existing tests pass.

## Path index
Spec §1 (principles), §2 (budgets), §5 (motion), §6 (Volt); Stitch reference `stitch_mirra_ai_personal_trainer/s15_today` + shipped Today `docs/smoke/ami-164/sbs-today-9.jpg`.
