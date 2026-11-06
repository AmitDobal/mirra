# AMI-210 — Plan chat + Rebuild v3 with Volt (S65, S66)

**Wave 2** · **Depends:** AMI-202; Stitch s65, s66 approved · Spec `docs/03-engineering/visual-first-r4.md` §4.13, §4.14, §6

## Scope
1. Plan chat per s65: Volt `sm` replaces the `M` avatar (think while preparing, cheer once on Apply), welcome `What should I change?`, quick asks as icon chips, proposal as before → after mini number cards for every diff kind, removed items as `− item` chips, impact chip, `Change` / `Apply`, quota chip. Clip coach text to `VOLT_BUBBLE_MAX_WORDS` for the welcome only; replies keep `sanitizeAiCopy`.
2. Rebuild per s66: `volt-think` clip while loading (`Rebuilding…`), lime hero with before/after week strips, 3 tiles, New/Before segment with photo rows, `Apply`, `Edit days` → `/plan-chat`. Keep Pro gate, error/retry, empty.

## File ownership (disjoint from other r4 tickets)
`features/coach/**` · `app/(tabs)/plan-chat.tsx`, `app/(tabs)/rebuild.tsx` · `src/content/plan-chat.ts`, `src/content/rebuild.ts` · reads `features/volt` (no edits)

## Acceptance criteria
- `smoke-core` plan-chat step reaches the proposal card and applies it.
- Rebuild loading shows the clip, then the result; reduced motion shows the poster.
- **Headless iOS only** (Android checks paused): `npm run e2e:ios` (idb) or `xcrun simctl boot` + `xcrun simctl io booted screenshot`. Never automate the host mouse or keyboard. Shut down every simulator you booted when done (`xcrun simctl shutdown <udid>`; the e2e script does this unless `--keep`).
- Screenshots at 390x844 (iPhone 15/16) and iPhone SE in `docs/smoke/ami-210/`, each next to its Stitch `screen.png` (side-by-side PNG), plus one reduced-motion set.
- Word budget: the screen's copy module passes `visual-budget.test.ts` (AMI-202); the screenshot word count is within the budget in `visual-first-r4.md` §2.
- Files ≤300 lines (prefer 250), tokens only (no hex), `sx()`/StyleSheet only, compose `ui/visual/*` parts (no local card restyles). `npm run typecheck -w @mirra/mobile`, lint and existing tests pass.

## Path index
Spec §1 (principles), §2 (budgets), §5 (motion), §6 (Volt); Stitch reference `stitch_mirra_ai_personal_trainer/s15_today` + shipped Today `docs/smoke/ami-164/sbs-today-9.jpg`.
