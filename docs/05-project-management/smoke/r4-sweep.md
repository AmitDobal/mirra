# Round 4 device sweep (AMI-198 e2e + AMI-215 visual sweep), 2026-12-03

Branch `qa/ami-198-e2e`, merged on top of `integrate/round4` (AMI-202..214, AMI-216..221). Headless iOS simulator (`mirra-e2e`, iOS 18.3), Expo Go, local API (`AI_PROVIDER=heuristic`).

## Runs

| Run | Command | Result |
|---|---|---|
| Visual sweep, 24 screens | `npm run e2e:visual` | PASS (150.9 s) |
| Visual sweep, reduced motion | `node e2e/scripts/e2e.mjs --platform ios --flows smoke-visual --reduced-motion` | PASS (146.7 s), static end states |
| Functional flows (onboarding fresh / persona / v3 plan / v3 you, exercise hub, smoke-core) | `npm run e2e:ios` | PASS, 6 / 6 flows |
| Word audit, rendered text | `node scripts/copy/word-audit.mjs e2e/artifacts/ios-<ts>` | 20 / 22 screens within budget |

## Fixed in this sweep

| Sev | Finding | Fix |
|---|---|---|
| P0 | Fuel tab and check-in result crashed: `useCountUp` called the non-worklet `countUpValue` on the UI thread | a98d798, regression test |
| P2 | 7 bottom sheets invisible to VoiceOver: the dismiss backdrop wrapped the sheet, so VoiceOver saw one "Dismiss" button (FormSheet, MealLogDetailSheet, DietPrefsSheet, MealDetailSheet, LogWeightSheet, DayHistorySheet, AiLimitSheet) | 4981b7f: backdrop is a sibling, sheet is a plain View |
| P2 | InfoButton, PerkRow, FuelHero backdrops hid content from VoiceOver | a98d798 |
| P3 | Live workout upcoming set chips repeated "8–12 reps" under every circle (Stitch s63 shows the range only) | 9e03fb9 |
| test | e2e Metro needs `MIRRA_EXPO_GO=1` after AMI-221 (app.config keeps the Expo Go runtime); Expo Go tools button hidden; strength tile tap and sheet close target the right element | ff508fb, 4981b7f, this commit |

## Word audit: still over budget (copy calls for the owner)

The audit counts VoiceOver labels; icon-only controls, chart summaries, catalog names and legal lines are filtered. Each remaining item was checked against the screenshot.

| Screen | Words / budget | What is drawn | Suggested trim |
|---|---|---|---|
| Check-in (`03-checkIn`) | 23 / 14 | "How are you today?", ENERGY, SLEEP Poor/OK/Great, SORE? None/Some/Very, muscle chips Shoulders/Legs/Back, Note, Photo, "Update my day", "Skip — rest counts" | Show muscle chips only after Some/Very (−3); "Skip — rest counts" → "Skip" (−2). Still ~18: the budget of 14 may be too tight for a 3-question form. |
| Check-in result (`04-checkInResult`) | 19 / 16 | "Plan stays.", Sleep OK, Fresh, workout line, Lighter, Keep plan, VOLUME, FATIGUE, "Looks good", "Keep original", "Week preview →" | Drop "Keep original" when the plan did not change (−2), or "Week preview →" → "Week →" (−1). |

## Known product follow-ups (not blockers)

- Bodyweight lifts show the "+ kg added" stepper.
- Live workout session is not persisted across an app crash.
- Volt celebrate clip is skipped on Rank.
- Goal rings read "Last 28 days" (no weekly data yet).
- Paywall trial copy is hidden when RevenueCat eligibility is unknown (Android, Expo Go). Expected; real eligibility needs a TestFlight build.
- Sign in with Apple and RevenueCat purchase cannot run in Expo Go; they are covered by unit tests and need the TestFlight pass in `GO-LIVE.md`.
