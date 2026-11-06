# AMI-212 — Alerts inbox v3 + short alert copy (S69)

**Wave 2** · **Depends:** AMI-202; Stitch s69 approved · Spec `docs/03-engineering/visual-first-r4.md` §4.16

## Scope
1. Per s69: title + `n new` chip + mark-all icon, one-line soft ask (`InfoButton` holds the footer sentence), filter chips with icons, rows with a coloured `IconTile` per kind, title ≤5 words, body ≤10, one pill, `Today` / `Earlier` groups, `Load older`. Empty: Volt sm + ≤6 words.
2. Reminder switches move to You › Alerts (AMI-213 renders them via `AlertsReminderPrefs`, still owned here).
3. Server copy: shorten notification titles/bodies in `apps/api/src/services/{notifications,badges}.ts` to the caps (title ≤5 words, body ≤10). Copy only; no schema change.

## File ownership (disjoint from other r4 tickets)
`features/alerts/**` · `app/(tabs)/alerts.tsx`, `app/alerts-preview.tsx` · `apps/api/src/services/notifications.ts`, `apps/api/src/services/badges.ts` (string constants only)

## Acceptance criteria
- `npm run typecheck -w @mirra/api` passes; a unit test asserts every server template meets the caps.
- Filters, mark-all, tap-to-route work headless.
- **Headless iOS only** (Android checks paused): `npm run e2e:ios` (idb) or `xcrun simctl boot` + `xcrun simctl io booted screenshot`. Never automate the host mouse or keyboard. Shut down every simulator you booted when done (`xcrun simctl shutdown <udid>`; the e2e script does this unless `--keep`).
- Screenshots at 390x844 (iPhone 15/16) and iPhone SE in `docs/smoke/ami-212/`, each next to its Stitch `screen.png` (side-by-side PNG), plus one reduced-motion set.
- Word budget: the screen's copy module passes `visual-budget.test.ts` (AMI-202); the screenshot word count is within the budget in `visual-first-r4.md` §2.
- Files ≤300 lines (prefer 250), tokens only (no hex), `sx()`/StyleSheet only, compose `ui/visual/*` parts (no local card restyles). `npm run typecheck -w @mirra/mobile`, lint and existing tests pass.

## Path index
Spec §1 (principles), §2 (budgets), §5 (motion), §6 (Volt); Stitch reference `stitch_mirra_ai_personal_trainer/s15_today` + shipped Today `docs/smoke/ami-164/sbs-today-9.jpg`.
