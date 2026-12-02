# Wave: Visual-first r4 — every post-onboarding screen like Today (AMI-202..215)

Spec: `docs/03-engineering/visual-first-r4.md` (principles, word budgets, per-screen changes, motion, Volt placement). Stitch prompts: `stitch/prompts/s50..s72_*_v3.md`; exports in `stitch_mirra_ai_personal_trainer/<same name>/` (index `stitch_mirra_ai_personal_trainer/V3_INDEX.md`). **Wave 0** = PM + user approve s50–s72 on branch `design/visual-first-r4` (worktree `../mirra-design-r4`) and decide D1 (Rank tier `Volt` → `Surge`), D2 (drop fake intensity curve), D3 (drop disabled adaptive-rebuild row). Exercise hub = AMI-200 (separate); onboarding = AMI-192..198 (separate).

| ID | Title | Wave | Depends on | Area |
| --- | --- | --- | --- | --- |
| AMI-202 | Visual-first primitives, micro-motion, word budgets, Today fixes | 1 | none | mobile |
| AMI-203 | Fuel tab + Log meal v3 (S50, S51) | 2 | AMI-202; Stitch s50, s51 approved | mobile |
| AMI-204 | Meal scan + result v3 (S52, S53) | 2 | AMI-202; Stitch s52, s53 approved | mobile |
| AMI-205 | Nutrition history v3 (S54) | 2 | AMI-202; Stitch s54 approved | mobile |
| AMI-206 | Progress, Compare and Goal v3 (S55, S56, S57) | 2 | AMI-202; Stitch s55–s57 approved | mobile |
| AMI-207 | Strength map, muscle sheet, tier ladder, Kinetic Rank v3 (S58–S61) | 2 | AMI-202; Stitch s58–s61 approved; PM decision D1 | mobile |
| AMI-208 | Exercise detail v3 (S62) | 2b | AMI-202; **AMI-200 merged**; Stitch s62 approved | mobile |
| AMI-209 | Live workout HUD + Workout complete v3 (S63, S64) | 2 | AMI-202; Stitch s63, s64 approved | mobile |
| AMI-210 | Plan chat + Rebuild v3 with Volt (S65, S66) | 2 | AMI-202; Stitch s65, s66 approved | mobile |
| AMI-211 | Daily check-in + result v3 with Volt (S67, S68) | 2 | AMI-202; Stitch s67, s68 approved | mobile |
| AMI-212 | Alerts inbox v3 + short alert copy (S69) | 2 | AMI-202; Stitch s69 approved | mobile + API copy |
| AMI-213 | You tab + personal details v3 (S70, S71) | 2 | AMI-202, AMI-206 (`GoalTimelineCard` variant); Stitch s70, s71 approved | mobile |
| AMI-214 | Paywall v3 (S72) | 2 | AMI-202; Stitch s72 approved | mobile |
| AMI-215 | Headless iOS visual sweep, word audit, Stitch parity (r4) | 3 | AMI-203..AMI-214 | e2e + docs |

Locks this wave: `src/ui/visual/**`, `src/ui/motion/micro.ts`, `src/content/visual-budget.ts` (AMI-202 in wave 1; wave-2 tickets only append their copy module to the budget test registry), `src/ui/index.ts` (AMI-202, append-only), `src/content/copy.ts` (each ticket removes only its own keys), `features/you/GoalTimelineCard.tsx` (AMI-206; AMI-213 consumes), `features/alerts/AlertsReminderPrefs.tsx` (AMI-212; AMI-213 mounts it), `features/volt/**` read-only (no geometry changes), `features/anatomy/**` untouched (AMI-201). Root `package.json` one line (AMI-215). No contract, D1 or migration change; no new npm dependencies (Reanimated, gesture-handler, SVG, expo-video already present). **Device checks are headless iOS only for now (no Android):** `npm run e2e:ios` / `xcrun simctl io booted screenshot`; shut down every simulator you booted; never automate the host mouse or keyboard.

---

# Wave: Onboarding v3 — Volt, one question per screen, give-backs (AMI-192..198, AMI-191 rescoped)

Architecture: `docs/03-engineering/onboarding-v3-volt.md`. Research: `docs/01-research/onboarding-character-motion.md`. Stitch prompts: `stitch/prompts/*_volt.md` + `s05r/s05s/s06r/s06s/s08r/s09r_reflect_*.md` (exports in `stitch_mirra_ai_personal_trainer/<same name>/`). **Wave 0** = PM + user approve the 33 v3 Stitch screens (branch `arch/onboarding-v3`) and the Volt style board on `design/volt-motion` (worktree `../mirra-volt`).

| ID | Title | Wave | Depends on | Area |
| --- | --- | --- | --- | --- |
| AMI-192 | Volt: shared spec + in-app `<Volt>` (Reanimated + SVG) + host | 1 | Stitch s03c/s05r | mobile |
| AMI-193 | Volt HyperFrames clips: splash formation, welcome, think, celebrate | 1 | AMI-192 first commit (`volt-spec.ts`), style board | motion + mobile assets |
| AMI-194 | Flow engine v3: split steps, sections, give-back rows, header v3, quiz shell, copy | 1 | none | mobile |
| AMI-195 | Screens A: YOU section + give-backs R0–R3 + VoltHost mount | 2 | AMI-192, AMI-194, Stitch s03c–s06s | mobile |
| AMI-196 | Screens B: TRAINING + PLAN sections + give-backs R4–R5 | 2 | AMI-192, AMI-194, Stitch s06i–s10c | mobile |
| AMI-197 | Volt brand screens: splash, welcome, generating, auth corner | 2 | AMI-192, AMI-193, AMI-194, Stitch s01c/s02e/s11c/s14c | mobile |
| AMI-191 | (rescoped) Week reveal + S43 with Volt, `volt-celebrate` commit | 2 | AMI-192, AMI-193, AMI-194, Stitch s12c/s43c | mobile |
| AMI-198 | Headless E2E (3 personas), word audit, Stitch parity sweep | 3 | AMI-191, AMI-195, AMI-196, AMI-197 | e2e + docs |

Locks this wave: `app/(onboarding)/_layout.tsx` (AMI-194 in wave 1; AMI-195 adds the `VoltHost` line in wave 2), `features/onboarding/flow/**` and `features/onboarding/v3/{QuizScreen,QuizBubble,Answer*,ChipGroup,ReflectScreen}.tsx` + `reflect/registry.ts` (AMI-194), `features/volt/**` (AMI-192), `src/content/onboarding-v3/*` (AMI-194 writes all; then `you.ts` AMI-195, `training.ts`/`plan.ts` AMI-196, `brand.ts` AMI-197, `commit.ts` AMI-191), `clips.generated.ts` + `manifest.json` (AMI-193 script only), `e2e/maestro/onboarding-fresh.yaml` (AMI-198). No contract or D1 change (`flowVersion` becomes `onb-v3`). No new npm dependencies. **Device checks are headless only:** `npm run e2e:ios` (idb) / `npm run e2e:android` (Maestro) from `infra/headless-e2e`, `xcrun simctl io`, `adb exec-out screencap`; never automate the host mouse or keyboard.

---

# Wave: Onboarding v2 — adaptive flow + HyperFrames motion (AMI-185..191)

Architecture: `docs/03-engineering/onboarding-v2-motion.md`. Stitch prompts: `stitch/prompts/{s01b,s02d,s03b,s06b,s06c,s06d,s09c,s11b,s43b}_*.md` (exports land in `stitch_mirra_ai_personal_trainer/<same name>/`). **Wave 0** = PM generates + approves those Stitch screens, and PM + user approve the motion style board on branch `design/motion-r3` (worktree `../mirra-motion-r3`).

| ID | Title | Wave | Depends on | Area |
| --- | --- | --- | --- | --- |
| AMI-185 | Motion assets: HyperFrames sources, render pipeline, v1 clips | 1 | style board approved | motion + mobile assets |
| AMI-186 | Adaptive onboarding flow engine: flow table, defaults, contracts, store | 1 | none | mobile + contracts |
| AMI-187 | MotionClip player (expo-video), reduced motion, haptics, FlowHeader primitive | 1 | none | mobile |
| AMI-188 | API: persist onboarding v2 fields (D1 0022) + plan / coach context | 2 | AMI-186 | API |
| AMI-189 | Quiz screens v2: persistent header, goal motion, target variants, strength baseline, physique + focus, cycle toggle | 2 | AMI-185, AMI-186, AMI-187, S03b/S06b/S06c/S06d/S09c | mobile |
| AMI-190 | Brand motion moments: splash sting, welcome hero, generating sequence | 2 | AMI-185, AMI-186, AMI-187, S01b/S02d/S11b | mobile |
| AMI-191 | Reveal motion: week reveal, S43 per-goal timeline + chart draw, commit success, tier-up sweep | 3 | AMI-186, AMI-187, AMI-189, AMI-185, S43b | mobile |

Locks this wave: `apps/mobile/app/(onboarding)/_layout.tsx` (AMI-189), `apps/mobile/package.json` (AMI-187; AMI-185 adds nothing there), root `package.json` (AMI-185, one script line), `apps/mobile/src/motion/clips.generated.ts` (AMI-185 script only), `src/content/onboarding.ts` (AMI-189 in wave 2), migration `0022` (AMI-188). AMI-186 touches every quiz route in wave 1 for nav lines only; wave 2 tickets own those files afterwards. **Expo Go rule:** only modules in `node_modules/expo/bundledNativeModules.json` (SDK 58); `expo-video` qualifies, nothing else new. UI smoke adds Expo Go iOS + Android screen recordings for every motion moment and one reduced-motion screenshot set.

---

# Wave: Goal timeline (AMI-178..182)

Architecture: `docs/03-engineering/goal-timeline.md`. Stitch prompts: `stitch/prompts/s43..s46_*.md` (exports land in `stitch_mirra_ai_personal_trainer/s43_*`..`s46_*`). Wave 0 = PM generates + approves S43-S46.

| ID | Title | Wave | Depends on | Area |
| --- | --- | --- | --- | --- |
| AMI-178 | Goal projection engine + contracts (shared, pure) | 1 | none | contracts (+ api assert script) |
| AMI-179 | Goal API: D1 `0021`, GET /v1/goal, restart, recompute triggers | 2 | AMI-178, AMI-176 | API |
| AMI-180 | Onboarding timeline: S06 rates, S12 line, S43 + commit, chart primitive | 2 | AMI-178, S43 | mobile |
| AMI-181 | GoalContext in every AI port + plan-chat goal impact | 3 | AMI-179 | API |
| AMI-182 | Goal screen (S44), You goal card (S45), Progress entry (S46) | 3 | AMI-179, AMI-180, AMI-176, S44-S46 | mobile |

Migration `0021` is reserved for AMI-179 (AMI-176 needs none; if it ever does, it takes `0022`). Locks: same list as below plus `apps/api/src/db/migrations/meta/_journal.json` and `apps/mobile/app/(onboarding)/_layout.tsx`.

---

# Wave: Strength Tiers + anatomy + plan-chat diff v2 (AMI-161..169)

Architecture: `docs/03-engineering/strength-tiers-and-chat-diff.md` (read your ticket's sections only).
Stitch prompts: `stitch/prompts/s34..s40_*.md`. Exports land in `stitch_mirra_ai_personal_trainer/s34_*`..`s40_*`.

| ID | Title | Wave | Depends on | Area |
| --- | --- | --- | --- | --- |
| AMI-161 | Exercise library, muscle taxonomy, name resolver + ExerciseTagger port | 1 | none | API + contracts |
| AMI-162 | Real anatomy SVG (M/F, front/back) + tier visual primitives | 1 | S37 colors approved | mobile |
| AMI-163 | Plan-chat diff v2 core: typed items, drafts, intent v2, real meal previews | 1 | none | API + contracts |
| AMI-164 | Kinetic Rank S33 fidelity, sx split, Today header / streak / rank chips | 1 | S40 approved | mobile |
| AMI-165 | Strength engine: standards, scoring lib, D1, endpoints, complete hook | 2 | AMI-161 | API + contracts |
| AMI-166 | Plan-chat v2 workout side: exercise swap/add/remove, schedule move, full_gym fix | 2 | AMI-161, AMI-163 | API |
| AMI-167 | Plan-chat proposal v2 UI (S39) | 2 | AMI-163, S39 | mobile |
| AMI-168 | Strength map, muscle detail, tier ladder screens (S34/S35/S37) | 3 | AMI-162, AMI-165 | mobile |
| AMI-169 | Exercise detail anatomy v2 + tier card, workout complete tier-up (S36/S38) | 3 | AMI-161, AMI-162, AMI-165 | mobile |

Parallel: everything inside one wave has disjoint file ownership. AMI-167 can start as soon as AMI-163 merges (it does not wait for AMI-165/166).

## Shared-file locks (append-only edits, rebase on `origin/main` before PR)

`packages/contracts/src/index.ts` · `apps/api/src/db/schema/index.ts` · `apps/api/src/app.ts` (route list) · `apps/api/package.json` (scripts) · `apps/mobile/src/lib/api/index.ts` · `docs/03-engineering/integrations.md` (port table rows).

Migration numbers are reserved: `0018` AMI-161, `0019` AMI-163, `0020` AMI-165.

## Common rules (every ticket)

- Builder, not lead: one ticket, own worktree from `origin/main`, `git push -u origin HEAD`, return ≤400 words (changes, files, commands, screenshot paths, gaps). Do not edit STATUS/handoff.
- `AGENTS.md` rules: Stitch is UI truth, tokens only (no hex in UI), files ≤300 lines (prefer 250), Zod on inputs, no `any`, ports + adapters for AI, `sx()`/StyleSheet only (no `className`).
- Every D1 query filters by `user_id`. AI copy goes through `sanitizeAiCopy`.
- `npm run typecheck -w @mirra/api` and `-w @mirra/mobile` pass; lint clean; existing `test:*` scripts still pass.
- UI tickets: screenshots in `docs/smoke/<ami-id>/` at 390x844 (iPhone 15/16) and iPhone SE, next to the Stitch `screen.png`, plus one Android emulator shot. Recipe: orchestrator local-run recipe (wrangler dev :8788 + Expo Go, dev user seeded).
