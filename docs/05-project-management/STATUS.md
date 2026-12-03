# STATUS

**Latest (2026-12-03, round 6):** `main` @ `30dab9c` — AMI-233..239: sex-aware imagery everywhere (`personArt(slot, sex)`, prefer-not shows male; cutouts, physique, exercise heroes, anatomy), bigger onboarding Volt + more cutouts, Ask Volt on Today + first-run guide, history hub (workouts, meals, weight, check-ins), free users in the app with AI behind Pro tags, My workouts templates (hand-made free, AI drafts Pro 2 credits, chat template drafts, start as an extra session), credits sheet copy (no "0 credits" confusion). Day-test paywall: Subscribe grants free Pro to any signed-in account when `EXPO_PUBLIC_ALLOW_DEV_AUTH=true` (store builds unchanged). Verified: mobile 801/801 unit, typecheck clean, API all `test:*` pass, iOS e2e 11/11 (incl. discover-pro, discover-free, history, templates, templates-free), visual sweep on 16 Pro, SE, female and reduced motion. **Deployed (day-test):** remote migration 0026 (backup `mirra-backups/mirra-db-2026-12-03-pre-r6.sql`), Worker `b91536ed` (rollback `5354890b`), EAS `day-test` iOS update `01a23d04-9919-7836-b248-bac39b20f184` (https://expo.dev/accounts/amitdobal141/projects/mirra/updates/48c1b492-aecb-4d12-acdf-38284882e395). Admin templates merged in mirra-web `26fd126` (not deployed). Known gaps: drag reorder rows do not part during drag; SE editor dose line truncates; duplicate template names allowed; AI template path and chat draft card verified by unit tests only on device.

**Earlier (round 5):** `main` @ `c529a2b` — full revamp AMI-224..231: hard AI paywall (0 free AI, server-gated, no-AI onboarding plan preview, dedupe migration 0025), r5 design system (`docs/02-design/r5-revamp.md`, replaces Stitch), Volt redesigned as a trainer mascot (7 poses), every screen rebuilt on the kit with motion, review fixes. Verified: mobile 704/704 unit, API 37/37 scripts, iOS e2e 6/6 + visual sweep on iPhone 16 Pro and SE. **Deployed (day-test):** remote migration 0025 (backup `mirra-backups/mirra-db-2026-12-03-pre-r5.sql`), Worker `5354890b` (rollback `ec39aeaa`), EAS `day-test` iOS update `01a23b8e-f0f7-7825-9dd1-1c73473b4a0f` (https://u.expo.dev/update/01a23b8e-f0f7-7825-9dd1-1c73473b4a0f). Admin AI gate merged in mirra-web `eba2ddb` (not deployed). Naming research: keep Mirra (`docs/01-research/naming-aso.md`).

**Earlier (round 4):** `main` @ `1ee7e28` holds the full first App Store release: round 3 onboarding v3 + Volt, round 4 visual-first screens (AMI-202..214), go-live work (AMI-216 admin ops, AMI-217 Sign in with Apple, AMI-218 RevenueCat SDK + webhook, AMI-219 admin parity, AMI-220 trial eligibility, AMI-221 iOS release config) and the AMI-198/215 device sweep (`smoke/r4-sweep.md`). Verified: mobile 646/646 unit, API 34/34 test scripts, typecheck clean, iOS e2e 6/6 functional flows + 24-screen visual sweep + reduced motion all PASS. **Deployed 2026-12-03 (day-test):** remote migrations 0022–0024 applied (backup `~/Documents/projects/mirra-backups/mirra-db-2026-12-03-pre-r4.sql`), Worker `ec39aeaa` from `d7c755a` (rollback `fcd1098e`), EAS Update `day-test` iOS https://u.expo.dev/update/01a23a14-2d82-7387-9c33-4217056b1aae. Dev header still on (Expo Go day-test); App Store build not started. Owner steps to launch: `GO-LIVE.md`. Marketing site + admin console: `/Users/vasusethia/Documents/projects/mirra-web` (site v2 @ `49873e9`, not deployed).

**Previous:** Hotfix AMI-199 @ `49cff83` ([#75](https://github.com/AmitDobal/mirra/pull/75)): diet safety guard (no beef/pork for Indian cuisine default; pre-generation catalog + prompt bans, post-generation dish/title guard, chef/plan-chat scans), free credits 40 -> 200/mo, per-feature token caps, neutral meal photos. No D1 migrations. API Worker `fcd1098e` (rollback `f99d5c6b`). EAS iOS https://u.expo.dev/update/01a1af62-c2a0-7be4-b538-fda10c7179a8 · Android https://u.expo.dev/update/01a1af67-9497-7077-9316-198539090188. Data fix `fix-banned-meals.mjs --remote --apply` pending user approval (dry run: 1 planned meal, 1 user).

| | |
| --- | --- |
| Product | Mirra |
| State | **DAY-TEST LIVE on round 6** (Worker `b91536ed`, EAS `day-test`) · App Store release pending owner steps in `GO-LIVE.md` |
| Repo | `/Users/vasusethia/Documents/projects/mirra` |
| Remote | https://github.com/AmitDobal/mirra |
| API | https://mirra-api.amit-dobalwork.workers.dev — Worker `b91536ed` (round 6; rollback `5354890b`) |
| Mobile | Expo SDK **58** — tip `8c8bc84` |
| Mobile day-test | iOS https://u.expo.dev/update/01a1af62-c2a0-7be4-b538-fda10c7179a8 · Android https://u.expo.dev/update/01a1af67-9497-7077-9316-198539090188 · [updates](https://expo.dev/accounts/amitdobal141/projects/mirra/updates) (`day-test`) |
| Local | API `:8787` · `npm run mobile` |
| UI SoT | `docs/02-design/r5-revamp.md` (Stitch is history only) |
| Smoke | `docs/05-project-management/SMOKE.md` |
| Day-test runbook | `docs/09-runbooks/ios-day-test.md` |

## 2026-11-01 — User-base session + You (#34/#35)

| | |
| --- | --- |
| Verdict | **PASS** (API + sim smoke); device reopen **pending** |
| PRs | [#34](https://github.com/AmitDobal/mirra/pull/34) session/hydrate · [#35](https://github.com/AmitDobal/mirra/pull/35) You from `/v1/me` |
| API | `GET /v1/me` → user + linked accounts (D1 `users` / `accounts`) |
| Mobile | Hydrate + cold-start → Today; You profile from API; sign-out clears local session |
| EAS | https://u.expo.dev/update/01a195bd-58de-73a6-9e7d-5c25cf639aab |
| Evidence | `/tmp/mirra-qa/user-base-e2e/` |
| Open | Prove app **reopen** on physical device after kill |

## 2026-11-01 — Restore smoke PASS + EAS

| | |
| --- | --- |
| Verdict | **PASS** — tabs sx (#17) + insights/actions/voice API (#20/#21) on prod |
| Main tip | `3289337` |
| API | insights/today, today/actions, voice/cue/today → 200 |
| Shots | `/tmp/mirra-qa/restore-all-screens/{today,fuel,coach,progress,you}.png` |
| EAS | https://expo.dev/accounts/amitdobal141/projects/mirra/updates/9a0ad4fd-3fbd-4524-8a74-461ccf2e522d |
| iOS manifest | https://u.expo.dev/update/01a19399-461a-759c-9338-f1ea1c1a2170 |

## Evidence (goal)

| Gate | Result |
| --- | --- |
| Mobile + API typecheck | PASS (re-verified) |
| Curl E2E | PASS — [Tester smoke Mirra app](ffde98c0-4dea-47fd-8087-6ee3afbbb96f) |
| Routes onboarding/tabs/workout | PASS |
| `expo export` ios | PASS |
| Integrate | [Integrate API purchases assets](d25fc8cc-2608-48b8-8c82-e40f2327e5cd) |

## Merge queue (merged to `main` 2026-10-31)

| PR | Scope | Linear |
| --- | --- | --- |
| [#1](https://github.com/AmitDobal/mirra/pull/1) | Wave 0 cuisine/prefs P0s | n/a |
| [#2](https://github.com/AmitDobal/mirra/pull/2) | Presence dots + day history (`0008`) | AMI-124 |
| [#3](https://github.com/AmitDobal/mirra/pull/3) | AI credits core (`0009`) | AMI-125 |
| [#4](https://github.com/AmitDobal/mirra/pull/4) | PersonalizationContextPort | AMI-122 |
| [#7](https://github.com/AmitDobal/mirra/pull/7) | Sex default `prefer_not` | AMI-126 |
| [#8](https://github.com/AmitDobal/mirra/pull/8) | Meal detail sheet + Chef chat (`0010`) | AMI-127 |
| [#5](https://github.com/AmitDobal/mirra/pull/5) | `sx()` arbitrary px radii | n/a |
| [#6](https://github.com/AmitDobal/mirra/pull/6) | S12 week-reveal Stitch parity | AMI-123 |

Branches #3, #4, #7, #8, #6 were rebased onto `main` (barrel-export conflicts only) and force-pushed with lease. Next: testers run smoke on `main`.

## Run

```bash
npm run api:dev
npm run mobile
```

## Post-goal polish (not blocking)

- Pixel QA every screen vs Stitch
- Live Better Auth / RevenueCat keys
- S11/S24 screen.png re-export
- Reduce remaining mock chrome on secondary tabs

Updated 2026-11-01 (user-base #34/#35 + EAS `01a195bd`).
