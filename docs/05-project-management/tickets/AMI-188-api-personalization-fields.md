# AMI-188 — API: persist onboarding v2 fields (D1 0022) + plan / coach context

**Wave 2** · parallel with AMI-189, AMI-190 · **Depends:** AMI-186 merged (contracts) · Arch §2.4, §2.7

## Why
Focus areas, strength baseline and the cycle flag only matter if the plan generator and coach use them. Old clients must keep working.

## Scope
1. Migration `apps/api/src/db/migrations/0022_onboarding_v2.sql` (number reserved): `preferences` + `focus_areas_json TEXT NULL`, `cycle_aware INTEGER NULL`, `strength_baseline_json TEXT NULL`, `flow_version TEXT NULL`. Drizzle schema + `_journal.json` entry. Back up prod D1 first (runbook used for 0021).
2. `routes/onboarding.ts`: store the fields when present; leave columns untouched when omitted (old clients). `cycleAware` stored only when `profile.sex = female`, else null.
3. `lib/prefs-out.ts`: echo the fields. `services/profile-update.ts` (`PATCH /v1/me/profile`) accepts `focusAreas` and `cycleAware` (same rules).
4. `services/plan-input.ts`: pass `focusAreas` (volume bias: +1 set/week per focus group, cap per existing tuning) and `strengthBaseline` (starting loads = 70–75 % e1RM via `lib/strength/e1rm.ts`, rounded to plate steps) into the `workout_plan` envelope (`profile.focusAreas`, `profile.startingLoads`; hashed as stable settings). Heuristic generator uses the same numbers.
5. `services/personalization-context.ts`: when `cycle_aware = 1`, add the exact §2.4 coach line. Never in meal/recipe contexts.
6. Account deletion unaffected (preferences already cascades); `assert-account-deletion.ts` still passes.

## File ownership
`apps/api/src/db/migrations/{0022_onboarding_v2.sql, meta/_journal.json}` · `apps/api/src/db/schema/profile.ts` · `apps/api/src/routes/onboarding.ts` · `apps/api/src/lib/prefs-out.ts` · `apps/api/src/services/{profile-update,plan-input,personalization-context}.ts` · `apps/api/src/adapters/{openai,heuristic}-plan-generator.ts` (input mapping only) · new tests under `apps/api/scripts/` + `package.json` script line.

## Acceptance criteria
1. `test:onboarding-v2` (new): old body (no new fields) → 200 and columns null; full body → stored and echoed; male + `cycleAware: true` → stored null; baseline bench 80 kg × 8 → starting bench ≈ 72.5 kg in the heuristic plan.
2. `test:context` still passes; envelope contains `focusAreas`/`startingLoads` only when set; recipe chat never has the cycle line.
3. All existing `test:*` suites and typecheck pass. Migration applied on local D1; prod apply listed as a PM step with backup path.

## Path index
`apps/api/src/{routes/onboarding.ts, lib/prefs-out.ts, lib/strength/e1rm.ts, services/plan-input.ts, services/personalization-context.ts, services/profile-update.ts}`, `docs/03-engineering/{d1-schema,ai-context-and-credits-architecture}.md`, `packages/contracts/src/onboarding.ts`.
