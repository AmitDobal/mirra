# AMI-214 — Paywall v3 (S72)

**Wave 2** · **Depends:** AMI-202; Stitch s72 approved · Spec `docs/03-engineering/visual-first-r4.md` §4.18

## Scope
1. Per s72: `MIRRA PRO` chip, Restore, close; photo hero `Your week, adaptive.` + `Live coach` chip; five benefit tiles with number chips; annual / monthly cards; `Start 7-day free trial`; links row; legal line verbatim.
2. Copy in `content/onboarding-checkout.ts`. `Sub-second` → `1 tap`. No change to RevenueCat port, gating or close rules.

## File ownership (disjoint from other r4 tickets)
`app/(onboarding)/paywall.tsx` · `features/onboarding/components/Paywall{Hero,FeatureList,PlanCard}.tsx` · `src/content/onboarding-checkout.ts`

## Acceptance criteria
- Purchase (stub provider) and restore paths unchanged; no-session close still goes to auth.
- Legal line text is byte-identical to before.
- **Headless iOS only** (Android checks paused): `npm run e2e:ios` (idb) or `xcrun simctl boot` + `xcrun simctl io booted screenshot`. Never automate the host mouse or keyboard. Shut down every simulator you booted when done (`xcrun simctl shutdown <udid>`; the e2e script does this unless `--keep`).
- Screenshots at 390x844 (iPhone 15/16) and iPhone SE in `docs/smoke/ami-214/`, each next to its Stitch `screen.png` (side-by-side PNG), plus one reduced-motion set.
- Word budget: the screen's copy module passes `visual-budget.test.ts` (AMI-202); the screenshot word count is within the budget in `visual-first-r4.md` §2.
- Files ≤300 lines (prefer 250), tokens only (no hex), `sx()`/StyleSheet only, compose `ui/visual/*` parts (no local card restyles). `npm run typecheck -w @mirra/mobile`, lint and existing tests pass.

## Path index
Spec §1 (principles), §2 (budgets), §5 (motion), §6 (Volt); Stitch reference `stitch_mirra_ai_personal_trainer/s15_today` + shipped Today `docs/smoke/ami-164/sbs-today-9.jpg`.
