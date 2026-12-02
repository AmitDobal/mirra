# AMI-211 — Daily check-in + result v3 with Volt (S67, S68)

**Wave 2** · **Depends:** AMI-202; Stitch s67, s68 approved · Spec `docs/03-engineering/visual-first-r4.md` §4.15, §6

## Scope
1. Check-in per s67: Volt md in the quiz spot with `How are you today?`, 5 battery tiles (energy), 3 moon tiles (sleep), soreness chips + area chips, `Note` / `Photo`, `Update my day`, `Skip — rest counts`.
2. Result per s68: Volt happy + 2–3-word line from the outcome, status chips, before → after session mini cards, 3 option pills, Volume / Fatigue tiles, `Looks good`, `Keep original`, `Week preview →` (→ `/rebuild`). Auto-apply state = chip under the Volt row.

## File ownership (disjoint from other r4 tickets)
`features/checkin/**` · `app/(tabs)/coach.tsx` · `src/content/checkin.ts` (new) · reads `features/volt`

## Acceptance criteria
- Full check-in → result → each of the 3 options persists (headless).
- Volt cheer on submit; at rest in reduced motion.
- **Headless iOS only** (Android checks paused): `npm run e2e:ios` (idb) or `xcrun simctl boot` + `xcrun simctl io booted screenshot`. Never automate the host mouse or keyboard. Shut down every simulator you booted when done (`xcrun simctl shutdown <udid>`; the e2e script does this unless `--keep`).
- Screenshots at 390x844 (iPhone 15/16) and iPhone SE in `docs/smoke/ami-211/`, each next to its Stitch `screen.png` (side-by-side PNG), plus one reduced-motion set.
- Word budget: the screen's copy module passes `visual-budget.test.ts` (AMI-202); the screenshot word count is within the budget in `visual-first-r4.md` §2.
- Files ≤300 lines (prefer 250), tokens only (no hex), `sx()`/StyleSheet only, compose `ui/visual/*` parts (no local card restyles). `npm run typecheck -w @mirra/mobile`, lint and existing tests pass.

## Path index
Spec §1 (principles), §2 (budgets), §5 (motion), §6 (Volt); Stitch reference `stitch_mirra_ai_personal_trainer/s15_today` + shipped Today `docs/smoke/ami-164/sbs-today-9.jpg`.
