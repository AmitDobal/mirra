# Mirra — agent notes

US iOS AI personal trainer.

## Design source of truth

**Round 5 (owner decision 2026-12-03):** `docs/02-design/r5-revamp.md` is the source of truth for layout, components, copy and motion; `docs/02-design/r5-audit.md` lists what it fixes. Build new and migrated screens from `@/ui/kit` (`apps/mobile/src/ui/kit/`) with roles from `apps/mobile/src/theme/r5.ts`.  
The Stitch exports (`stitch_mirra_ai_personal_trainer/`) are history: they still describe screens not yet migrated, and the colour hexes in `kinetic_performance/DESIGN.md` are unchanged.  
Do not invent alternate colors, radii, or tab chrome.

## Stack source of truth

`docs/03-engineering/stack.md` — Expo 57 mobile + **Cloudflare Workers (Hono/D1/R2)** API.  
**Not Spring Boot.** Payments: **RevenueCat** on mobile.

Mirror client patterns from:

1. `/Users/vasusethia/Documents/projects/hitdm-app`
2. `/Users/vasusethia/Documents/projects/lowline`
3. `/Users/vasusethia/Documents/projects/AppForge/apps/tearead`

Mirror backend patterns from:

1. `/Users/vasusethia/Documents/projects/hitdm` (Workers, D1, R2, Queues, Drizzle)

## PM vs builders

- **Lead / orchestrator seat** → dispatch only. **Never** implement `apps/mobile` / `apps/api` feature code. Rule: `.cursor/rules/91-orchestrate-dont-build.mdc`.
- **Single ship line** → only `main` (or one short-lived `integrate/*` merged same session). Never EAS/day-test from a dirty primary or unmerged WIP. Rule: `.cursor/rules/92-single-integrate-branch.mdc`. Expo styling = `sx()` / StyleSheet only (NativeWind/`className` is off).
- **PM** → `PROMPT-PM.md` — STATUS, handoff, dispatch. No feature code.
- **Builders** → one ticket, path index, ≤400 word return. Push branch. Smoke-test with real screenshots vs Stitch when UI.
- Files ≤ **300** lines (prefer 250). Theme tokens; no hex in UI. Zod contracts.
- **Integrations = ports + adapters.** Never call OpenAI / RevenueCat / R2 / etc. from UI or routes directly. Factories pick the provider (`AI_PROVIDER`, purchases stub vs RC). See `docs/03-engineering/integrations.md`. New vendor = new adapter + factory case, same port.

## Subagent rules (owner rule 2026-12-03, adapted from hitdm `AGENTS.md`)

1. **Model per seat.** Opus is the main model: lead thread and every critical seat (architecture, merges and conflict resolution, feature builds that ship, payments, auth, D1 migrations, prod deploys, security, release QA sign-off). Sonnet only for general-purpose or mechanical seats (searches, doc edits, copy, scaffolds, screenshot runs, one-file fixes). Unsure whether a seat is critical: use Opus.
2. **At most 3 agents at once.** Agents rely on test/e2e pass-fail and text assertions and read only a handful of screenshots. Hand them a short digest or path index, never the whole docs tree. Return ≤400 words or a P0–P3 table.
3. **Delivery loop.** Every feature or fix runs: design note (data model/DDL, cost, abuse, admin side, what can break) → build → unit/integration tests → headless iOS UI check → feedback → fix → repeat until green. The lead reviews and merges.
4. **One heavy job at a time.** Owner's Mac freezes under load. Never run a full test suite, simulator e2e run, `next build`, `wrangler deploy` or EAS build next to another heavy job, in any repo. Before starting, check `pgrep -fl "maestro|xcodebuild|Simulator|jest|vitest|next build|wrangler"`. Shut down every simulator you booted. Put this rule in every subagent prompt that runs tests.
5. **Break-proof every change.** Before building, list what can break (plan × account state × onboarding state, empty, max, duplicate, retry, offline, dependency down) and name every existing flow the change touches. Each case gets a test or a one-line reason why not. Put this rule in every subagent prompt that builds, fixes or removes code.
6. **Admin console never left behind.** Every new or changed plan, credit cap, feature flag, entitlement or limit must be viewable and manageable from the admin console (`../mirra-web/apps/admin`) in the same piece of work. Never build admin screens inside this repo.
7. **Git holds the product only.** Commit code, shipped assets, tests, migrations, config and text docs. Research screenshots, QA captures, renders, generated media, scratch output and local tool folders (`.claude/`, `graphify-out/`) stay local and go in `.gitignore` before they are created.
8. **UI work always runs three skills.** In `apps/mobile` the r5 spec (`docs/02-design/r5-revamp.md`) wins on layout, color, radii and motion; the skills polish inside it. `unslop` and `find-animation-opportunities` on every new or changed screen (transform/opacity only, reduced motion respected); `chatgpt-image` whenever a screen needs an image. Put this rule in every subagent prompt that builds or changes UI.
9. **Push branches, then remove finished worktrees.** After a ticket merges into `main`: `git worktree remove <path>` and delete the branch. Ending a session with finished worktrees listed is a fail.

## Skills

`react-native-expo`, `react-native-core`, `react-native-reusables`, `avoid-ai-design`, `context-budget`, Cloudflare Workers skills when touching `apps/api`
