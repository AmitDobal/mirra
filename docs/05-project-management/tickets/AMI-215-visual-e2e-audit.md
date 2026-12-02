# AMI-215 — Headless iOS visual sweep, word audit, Stitch parity (r4)

**Wave 3** · **Depends:** AMI-203..AMI-214 · Spec `docs/03-engineering/visual-first-r4.md` §2, §5

## Scope
1. New flow `e2e/maestro/smoke-visual.yaml`, run by the iOS runner: seeded user → screenshots of every r4 screen and state (Fuel, Log meal, scan, result, History, Progress, Compare, Goal, Strength, sheet, ladder, Rank, Exercise detail, Live, Complete, Plan chat, Rebuild, Check-in + result, Alerts, You, Details, Paywall). Repeat with reduced motion on via the dev-only `EXPO_PUBLIC_FORCE_REDUCED_MOTION=1` env (added by AMI-202), passed by the orchestrator; never through the host UI.
2. `scripts/copy/word-audit.mjs`: reads the runner's accessibility dump per screenshot and counts words with the §2 rules; fails over budget.
3. `docs/smoke/ami-215/`: side-by-side PNGs (app | Stitch v3) + a table: screen, words, budget, parity notes.

## File ownership (disjoint from other r4 tickets)
`e2e/maestro/smoke-visual.yaml` (new) · `e2e/maestro/subflows/visual-*.yaml` (new) · `scripts/copy/word-audit.mjs` (new) · root `package.json` (one script line `e2e:visual`) · `docs/smoke/ami-215/**`

## Acceptance criteria
- `npm run e2e:visual` passes headless on iOS and shuts the simulator down at the end.
- Every screen within budget; parity deviations listed with an owner ticket.
- **Headless iOS only** (Android checks paused): `npm run e2e:ios` (idb) or `xcrun simctl boot` + `xcrun simctl io booted screenshot`. Never automate the host mouse or keyboard. Shut down every simulator you booted when done (`xcrun simctl shutdown <udid>`; the e2e script does this unless `--keep`).
- Screenshots at 390x844 (iPhone 15/16) and iPhone SE in `docs/smoke/ami-215/`, each next to its Stitch `screen.png` (side-by-side PNG), plus one reduced-motion set.
- Word budget: the screen's copy module passes `visual-budget.test.ts` (AMI-202); the screenshot word count is within the budget in `visual-first-r4.md` §2.
- Files ≤300 lines (prefer 250), tokens only (no hex), `sx()`/StyleSheet only, compose `ui/visual/*` parts (no local card restyles). `npm run typecheck -w @mirra/mobile`, lint and existing tests pass.

## Path index
Spec §1 (principles), §2 (budgets), §5 (motion), §6 (Volt); Stitch reference `stitch_mirra_ai_personal_trainer/s15_today` + shipped Today `docs/smoke/ami-164/sbs-today-9.jpg`.
