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
