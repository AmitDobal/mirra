# Onboarding v2: adaptive flow + motion system

**Status:** architecture for AMI-185..191 (2026-11-05), locked unless PM reopens. **Ask (user):** "Screens should feel classy. Use HyperFrames motion graphics in the app, e.g. onboarding. Make onboarding adapt: fat loss follows a fat-loss path, gender changes what you see." **Inputs:** Stitch S01–S14, S02 variants, S09b, S13 variants, S43; `goal-timeline.md` (engine, S43 modes); `onboarding-funnel.md` (auth before paywall); `learnings-symmetry-video.md` (end of onboarding is a hot screen); AMI-175 transitions (`ui/nav/transitions.ts`: native slide, no fades). **Rules:** Stitch is UI truth, tokens only, `sx()`/StyleSheet, files ≤300 lines, Zod contracts, optional fields only, **no native module that Expo Go 58 lacks** (day-test is an OTA into Expo Go).

## 0. Decisions

- **One typed flow table drives the quiz.** Routes stop hardcoding `router.push(next)` and `step={n}`. A pure resolver turns answers into the visible step list; routes ask it for `next`, `index`, `total`, `variant`. No if-else per screen.
- **Goal picks the path, sex picks the look, experience and age pick defaults and guards.** Goal is asked first (before sex), so the goal screen motion is abstract and gender-neutral.
- **Video for brand moments, code for data moments.** HyperFrames renders short, silent, seamless MP4 loops for moments that carry no user data (splash, welcome, goal tiles, generating, tier sweep). Anything showing the user's numbers (week reveal, timeline chart, commit, progress) animates in-app with Reanimated 4 + react-native-svg.
- **Player: `expo-video`.** It is in Expo Go 58 (proof in §4.2). `expo-av` is gone from SDK 58. No Lottie, no Skia, no WebView playback.
- **No copy baked into video** except the `Mirra` wordmark in the splash sting. All text stays in `src/content/` so Stitch copy checks still work.
- **Stack transitions stay native slides** (AMI-175 test "no transition ever fades" stays green). Polish comes from a persistent quiz header with an animated progress bar, short content entrances and haptics.

## 1. Current funnel audit (main @ 6c208df)

Order (`funnel-steps.ts`): splash → welcome → goal → experience → body-stats → target → physique → equipment → schedule → lifestyle → diet → cuisine → trainer → mirror → generating → week-reveal → timeline → auth → paywall (auth before paywall per `onboarding-funnel.md`). Quiz steps carry a hardcoded `ProgressHeader step={1..12}` with `total = 12`.

| Route (Stitch) | Asks / does | Data captured | Generic today |
| --- | --- | --- | --- |
| splash (S01) | wordmark, 1.4 s Moti fade | none | static fade, no brand sting |
| welcome (S02 v2) | hook, 3-step card, collage | none | static; file is 317 lines (over limit) |
| goal (S03) | 5 goals | `goal` | no visual per goal; default preselected `build_muscle` |
| experience (S04) | 4 levels | `experience` | none (fine) |
| body-stats (S05) | sex, age, height, weight, units | `sex age heightCm weightKg units` | sex only swaps a few photos later |
| target (S06) | goal weight stepper + pace | `goalWeightKg pace` | shown to every goal; stepper ignores goal direction; `consistent`/`performance` users must "Skip" a weight screen |
| physique (no Stitch) | 5 looks, optional | `physiqueTarget` | same list and order for every sex and goal |
| equipment (S07) | kit multi-select | `equipment` | fine |
| schedule (S08) | days + minutes | `trainingDays sessionMinutes` | default M/W/F 45 min for everyone |
| lifestyle (no Stitch) | free text, optional | `lifestyleNotes` | same placeholder for all |
| diet (S09) | patterns + avoid | `diet foodsToAvoid` | fine |
| cuisine (no Stitch) | cuisines (min 1) | `cuisines cuisineOther` | fine |
| trainer (S09b) | persona grid + voice | `trainerPersona` | fine |
| mirror (S10) | optional selfie | `mirrorUri/mirrorMediaId` | shown to minors too |
| generating (S11) | AI build + Moti shimmer | plan | status lines and badges are fixed strings ("BARBELL + DUMBBELL", "VO2 RECOVERY") |
| week-reveal (S12) | plan preview | plan option | title/sub same for all goals |
| timeline (S43) | ETA chart + hold-to-commit | `commitment` | modes exist (eta/horizon/hold) but `performance`/`consistent` get a weight chart with no weight goal; commit line generic |
| auth (S14) / paywall (S13) | save plan / purchase | session, plan | out of scope here |

Imagery today: `imagery.ts` maps `female → female`, `male | prefer_not → male`.

## 2. Personalization

### 2.1 Context and enums
`FlowCtx = { goal, sex, experience, ageBand }`, derived from answers. `ageBand`: `minor` (13–17), `adult` (18–39), `midlife` (40–54), `senior` (55+). Goal ids stay as in contracts; display names: `lose_fat` Lose fat · `build_muscle` Build muscle · `recomp` Recomp · `performance` **Get stronger** (was "Performance"; engine already maps it to `strength`) · `consistent` Get consistent.

### 2.2 Step visibility (the flow table)
`apps/mobile/src/features/onboarding/flow/flow-table.ts`. Each row: `{ id, when?: When, variant?: VariantRule, required: boolean }`. `When = { goals?, notGoals?, sexes?, minAge?, notExperience? }`, evaluated by one `matches(when, ctx)`.

| Step | Shown when | Variant key |
| --- | --- | --- |
| goal, experience, body-stats | always | none |
| target | goal ∈ lose_fat, build_muscle, recomp | `down` / `up` / `hold` by goal |
| **strength-baseline** (new, S06c) | goal = performance and experience ≠ new | none |
| physique (+ focus areas, S06d) | goal ≠ consistent | sex: `female` / `male` / `neutral` |
| equipment, schedule, diet, cuisine, trainer | always | none |
| lifestyle | always | `female` adds the cycle toggle |
| mirror | age ≥ 18 | goal copy |
| generating, week-reveal, timeline | always (not counted in progress) | goal |

Examples: lose_fat / female / months / 29 → 12 quiz steps. performance / male / y1_2 → 12 (baseline replaces target). consistent / prefer_not / new / 16 → 9 (no target, physique, mirror). Progress `total` is the resolved count, so changing the goal re-totals and the bar animates.

### 2.3 Matrix by primary goal

| Item | lose_fat | build_muscle | recomp | performance (Get stronger) | consistent |
| --- | --- | --- | --- | --- | --- |
| S03 motion tile | `goal-lose-fat` | `goal-build-muscle` | `goal-recomp` | `goal-strength` | `goal-consistency` |
| S06 target | down: default round(w×0.92), range [BMI 18.5 weight, w−1] | up: default round(w×1.04), range [w+1, w×1.2] | hold: default w, range w±3, **pace hidden** (sends `pace: null`) | skipped (`goalWeightKg: null, pace: null`) | skipped |
| S06 title / sub | "Your target" / "Pick a goal weight and how fast to lose." | "Your target" / "Pick a goal weight and how fast to gain." | "Hold and rebuild" / "Recomp keeps your weight close. Adjust a little if you want." | — | — |
| Baseline (S06c) | — | — | — | optional, "Not sure yet" skips | — |
| Physique order, `prefer_not` only (first item; female/male use §2.4) | lean_cut | muscular | athletic | strong | step skipped |
| Schedule default | exp default | exp default | exp default | exp default, 60 min if exp ≥ y1_2 | 3 days, 30 min |
| Mirror copy | "Photos show change the scale misses." | default | "Recomp shows in photos first." | default | default |
| S11 status lines | "Setting your deficit…", "Protecting your muscle…", "Matching cuisine…", "Building week…" | "Planning your surplus…", "Stacking volume…", "Matching cuisine…", "Building week…" | "Holding your calories…", "Balancing lifts…", same tail | "Setting starting loads…", "Planning your top sets…", same tail | "Fitting your days…", "Keeping sessions short…", same tail |
| S12 sub | "Built to drop fat and keep muscle." | "Built to add muscle week by week." | "Built to change shape at the same weight." | "Built to raise your lifts." | "Built around the days you picked." |
| S43 mode (goal-timeline §1) | `eta` (or `horizon` on skip) | `eta` / `horizon` | `hold`: band + "Often visible in photos around weeks 8–12" + 4-week photo checks | `milestones`: "Strength usually climbs first · weeks 2–6", "First tier · after 2 logged sessions" (no date), habit 30 | `milestones`: habit 14 / 30 / 66 + week-dots strip instead of the chart |
| S43 commit line | "I commit to my {n} sessions and logging my meals." | "I commit to my {n} sessions and hitting my protein." | "I commit to my {n} sessions this week." | "I commit to my {n} sessions and logging every set." | "I commit to showing up {n} days this week." |

S43 without a weight goal uses Stitch S43b (§6). The engine already returns these modes; AMI-191 only picks layout and copy.

### 2.4 Matrix by sex (asked at step 3, so it shapes steps 4+)

| Item | female | male | prefer_not (`unspecified`) |
| --- | --- | --- | --- |
| People imagery (`imagery.ts`) | female set | male set | **mixed**: S11/S12 cards alternate F/M/F by index; single-hero slots (S06, S13 coach) use the abstract motion poster |
| Physique labels/order (same 5 ids, no contract change) | Toned & defined, Lean & cut, Athletic, Strong & capable, Muscular | Lean & cut, Muscular, Athletic, Strong & capable, Toned & defined | goal order only |
| Focus areas (max 3, optional) order | glutes, legs, core, arms, shoulders, back, chest | chest, arms, shoulders, back, core, legs, glutes | legs, back, chest, shoulders, arms, core, glutes |
| Focus preview figure | `AnatomyFigure` female front | male front | the figure AMI-175 uses for `unspecified` |
| Lifestyle | + optional toggle "Flex my training around my cycle" / "Mirra asks how you feel. Nothing is tracked." default off | none | none |
| kcal floor, BMR | engine (goal-timeline §2) | engine | engine mean |

Cycle rule (medical-free): the flag only adds one coach-context line: "User asked to flex intensity around her cycle. Ask how she feels; never infer or mention a phase." No dates, no tracking, no symptoms.

### 2.5 Matrix by experience and age

| Item | new | months | y1_2 | y3_plus |
| --- | --- | --- | --- | --- |
| Schedule default | M/W/F, 30 min | M/W/F, 45 min | M/T/Th/F, 45 min | M/T/Th/F, 60 min |
| Strength baseline | hidden | shown (perf.) | shown | shown |

| Age band | Effect |
| --- | --- |
| minor 13–17 | aggressive pace hidden + existing `minorPace` line; mirror step skipped; default session ≤45 min |
| adult 18–39 | defaults above |
| midlife 40–54 | schedule shows the existing "Balanced 48h recovery" note as selected chip; no other change |
| senior 55+ | default session capped at 45 min; physique order starts with `strong` |

### 2.6 Defaults and validation
- `flow-defaults.ts`: one table keyed by goal / experience / ageBand returns defaults for `goalWeightKg pace trainingDays sessionMinutes physique order`. Applied by `setGoal / setExperience / setSex / setAge` **only to fields the user has not touched** (store keeps `touched: Partial<Record<keyof OnboardingAnswers, true>>`).
- Each table row has `canContinue(answers)`: target respects the direction range (stepper clamps; no error state needed), baseline rows need `weight > 0 && 1 ≤ reps ≤ 20` or are absent, focus areas ≤3, cuisine ≥1 (existing).
- `normalizeForSubmit(answers, ctx)` runs in `map-body.ts`: hidden target → `goalWeightKg: null, pace: null`; hold → `pace: null`; hidden baseline → null; `cycleAware` only when sex = female; minors never send `pace: "aggressive"`.
- Back navigation pops the native stack; after "Edit answers" the resolver recomputes from current answers.

### 2.7 Contracts (backward compatible, AMI-186)
`packages/contracts/src/onboarding.ts`, all `.nullable().optional()`, old clients unaffected:
```ts
FOCUS_AREA_IDS = ["glutes","legs","core","arms","shoulders","back","chest"] as const;
preferences.focusAreas: z.array(FocusAreaSchema).max(3)
preferences.cycleAware: z.boolean()
preferences.strengthBaseline: z.array(z.object({ lift: z.enum(["bench_press","back_squat","deadlift","overhead_press"]), weightKg: z.number().positive().max(500), reps: z.number().int().min(1).max(20) })).max(4)
preferences.flowVersion: z.string().max(32)          // "onb-v2"; which table produced the answers
```
Lift ids must match `exercise-library.ts` ids (builder verifies, maps if named differently). API (AMI-188): migration **0022** adds `preferences.focus_areas_json`, `cycle_aware`, `strength_baseline_json`, `flow_version`; `prefs-out.ts` echoes; `plan-input.ts` passes `focusAreas` (volume bias) and `strengthBaseline` (starting loads from e1RM, `apps/api/src/lib/strength/e1rm.ts`) to `PlanGenerator`; `personalization-context.ts` adds the cycle line. API ignores `cycleAware` unless `profile.sex = female`.

## 3. Motion moments

| Moment | Screen | Technique | Clip / component | Trigger and end |
| --- | --- | --- | --- | --- |
| Logo sting | S01 | HyperFrames MP4, once | `splash-sting` | play once, hold last frame = S01 static; route on `playToEnd` or 2.4 s timeout |
| Welcome hero loop | S02d | HyperFrames MP4, loop | `welcome-hero` | autoplay while focused |
| Goal tiles | S03b | HyperFrames MP4, loop ×5 | `goal-<id>` | one player; on select, show poster of new clip, `replaceAsync`, hide poster on first frame |
| Generating sequence | S11b | MP4 loop bg + Reanimated status | `generating-blueprint` + existing status text | real job state drives text/progress; video is ambient |
| Week reveal | S12 | Reanimated | stagger: day strip (40 ms steps), cards rise 12 pt, 280 ms | once on mount + `success` haptic |
| Timeline reveal | S43 | Reanimated + SVG | wedge fill 0→16 %, expected line `strokeDashoffset` draw 900 ms, milestones stagger | once; reduced motion = final state |
| Commit success | S43 | Reanimated + SVG | lime ring draw 360 ms + check, pill settles | `notificationAsync(Success)` (exists) |
| Tier-up | S38 | MP4 once behind SVG badge | `tier-sweep` (tier-neutral light sweep) + AMI-162 hex badge scale 0.9→1 | badge colour stays in-app (tier tokens), never baked in |

Style rules (the "classy" bar, checked at review): one focal motion at a time; ease `power3.out` / `expo.out`, no bounce, no elastic, no shake; UI motion 200–400 ms, video beats ≥600 ms; lime used for one accent beat per clip, lavender for structure; flat shapes, no glow blobs, no particles or confetti, no gradients except a vignette to the canvas colour; Space Grotesk only for the wordmark; no people in clips (keeps goal tiles neutral before sex is known and avoids F/M variants).

## 4. Video pipeline

### 4.1 Sources and render
- Sources: `motion/<clip-id>/` HyperFrames projects (`index.html`, `hyperframes.json`, compositions). Shared `motion/_shared/kinetic.css` holds DESIGN.md tokens as CSS variables; compositions use only `var(--…)` (render script greps for hex outside that file). Goal tiles are **one** project `motion/goal-tiles/` with a `goal` variable rendered via `--batch`.
- Render: `node scripts/motion/render.mjs [clip-id]` →
  1. `npx hyperframes render motion/<id> --format mp4 --fps 30 --quality delivery -o .motion-out/<id>.mp4` (batch for goal tiles).
  2. `ffmpeg -i in -an -c:v libx264 -profile:v high -pix_fmt yuv420p -crf <clip crf> -preset slow -movflags +faststart -colorspace bt709 -color_primaries bt709 -color_trc bt709 -vf scale=<w>:<h> out.mp4` (no audio track at all).
  3. Poster: `ffmpeg -ss <posterAt> -frames:v 1` → `.webp` q80.
  4. Gates: size ≤ per-clip budget and total ≤ budget; loop seam SSIM(first, last+1 frame) ≥ 0.98 for `loop: true`; corner pixel within ±2 of the slot token.
  5. Writes `apps/mobile/assets/motion/<id>.mp4`, `<id>.poster.webp`, and generates `apps/mobile/src/motion/clips.generated.ts` (literal `require`s + `{ w, h, durationMs, loop, bgToken, posterAt, bytes }`).
- `.motion-out/` is gitignored. Sources and final assets are committed; intermediates are not.

### 4.2 Player (`expo-video`) and Expo Go proof
- `node_modules/expo/bundledNativeModules.json` (expo 58.0.22) lists `"expo-video": "~58.0.13"`; Expo Go 58 ships every module on that list. `expo-av` is not on it. `app.json` uses `runtimeVersion.policy: "sdkVersion"` (`exposdk:58.0.0`), so `npx expo install expo-video` is a JS-only change for the day-test OTA. Do **not** add the `expo-video` config plugin (PiP/background not needed).
- Guard for future standalone binaries: `requireOptionalNativeModule("ExpoVideo")` null → poster only, never a crash.
- `apps/mobile/src/ui/motion/MotionClip.tsx`: `useVideoPlayer(source, p => { p.loop; p.muted = true; p.audioMixingMode = "mixWithOthers"; })`, `VideoView` with `nativeControls={false}`, `contentFit="cover"`, `allowsPictureInPicture={false}`, Android `surfaceType="textureView"` (clips to the card radius), `pointerEvents="none"`, `accessible={false}` (decorative). Poster `Image` on top until `onFirstFrameRender`, then 150 ms opacity out. Pauses on blur (`useIsFocused`) and app background. Max one playing clip per screen.
- Reduced motion: Reanimated `useReducedMotion()` → poster only, no autoplay; in-app animations jump to their end state. Same hook gates entrances (§5).

### 4.3 Budget (OTA bundle; assets/ is 7.7 MB today)

| Clip | Slot (pt) | Render px | Length | Loop | Budget |
| --- | --- | --- | --- | --- | --- |
| splash-sting | 240×240 | 720×720 | 1.8 s | no | 150 KB |
| welcome-hero | 350×280 | 720×576 | 6 s | yes | 450 KB |
| goal-{lose-fat,build-muscle,recomp,strength,consistency} | 350×160 | 720×336 | 4 s | yes | 160 KB each |
| generating-blueprint | 350×350 | 720×720 | 6 s | yes | 400 KB |
| tier-sweep | 350×260 | 720×528 | 1.6 s | no | 180 KB |
| posters (9) | | same | | | ≤35 KB each |

Total cap **2.5 MB** (≈1.98 MB video + ≤0.32 MB posters), enforced by the script. 30 fps, dims multiples of 16, CRF 26–30 tuned per clip. Each clip renders on the exact token of its slot (`surface` #131313 for canvas slots, `surface-container-low` for cards) and sits inside a bounded slot (radius 24 card or a vignetted square), so a ±1 colour shift from YUV never shows as a box edge. Splash is the only borderless clip; it vignettes to `surface` and is checked on device.

### 4.4 Review gate (every clip, before merge)
1. Style board sign-off (PM + user) on `design/motion-r3` before final renders.
2. Contact sheet (`npx hyperframes snapshot` at 0/25/50/75/100 %) placed next to the Stitch `screen.png` of its slot in `docs/smoke/ami-185/`.
3. Token check (no hex outside `kinetic.css`), §3 style rules, no baked copy.
4. Script gates (size, seam, corner colour) pass.
5. On device: Expo Go iOS and Android screen recordings of each moment in the consuming ticket's smoke folder, plus a reduced-motion screenshot showing posters.

## 5. Transitions, header, haptics
- **Persistent quiz header.** `app/(onboarding)/_layout.tsx` renders `FlowHeader` above the `Stack` (outside the animated screens), visible only for quiz steps. Chrome = Stitch S05: 40 pt round back button (surface-container-high), centred pill `STEP n / N` (lime `STEP`, label caps), 6 pt track `surface-container-highest` with lime fill. Fill animates `withTiming(index/total, 320 ms, Easing.out(Easing.cubic))`; total changes animate too. Screens drop their own `ProgressHeader`; `OnboardingShell` gains `topInset={false}` for quiz steps. Back calls `router.back()`.
- **Stack:** unchanged native slide (`transition("push")`), swipe-back kept. No fades.
- **Content entrance:** first mount of each quiz screen: title, sub, then option rows rise 8 pt and fade in, 240 ms, 30 ms stagger, capped at 6 items (Reanimated `entering`). Not replayed on back. Off under reduced motion.
- **Selection feedback:** `SelectRow`/chips scale 0.98 on press (DESIGN.md "pressed 0.97") and border/fill change in 160 ms.
- **Haptics** (`src/lib/haptics.ts`, expo-haptics already installed, all calls `.catch(() => undefined)`): `select()` = `selectionAsync` on option/chip/day toggle; `step()` = `impactAsync(Light)` on Continue; `success()` = notification Success on week-reveal arrival and commit. Nothing on scroll or typing.

## 6. Stitch work (Wave 0, prompts in `stitch/prompts/`)
`s01b_splash_sting`, `s02d_welcome_motion`, `s03b_goal_motion`, `s06b_target_variants` (down / up / hold), `s06c_strength_baseline`, `s06d_physique_focus` (female / male), `s09c_lifestyle_cycle` (female / other), `s11b_generating_motion`, `s43b_timeline_milestones` (recomp hold / strength / consistency). Motion slots are drawn as a flat `surface-container-low` box with a 1 px dashed `outline-variant` border and a tiny caps label `MOTION · <clip-id>`, so builders know the exact frame; the label is not shipped. S12, S04, S05, S07, S08, S09, S09b, S10, S13, S14 keep their layouts (copy-only changes above).

## 7. Tickets
See `docs/05-project-management/tickets/README.md` (AMI-185..191). Locks for this wave: `apps/mobile/app/(onboarding)/_layout.tsx` (AMI-189 only), `apps/mobile/package.json` (AMI-187 only), migration `0022` (AMI-188), `apps/mobile/src/motion/clips.generated.ts` (written only by AMI-185's script).

## 8. Open items (calls made)
- "Performance" label becomes "Get stronger" (id unchanged). PM can revert in copy only.
- `prefer_not` imagery is mixed, not male. Reversible in `imagery.ts`.
- Strength baseline does not seed the Strength Map (tiers come only from logged sets, AMI-165). It sets starting loads only.
- Analytics on step views waits for `AnalyticsPort` (learnings P0); `flowVersion` is stored so v1/v2 cohorts can be split later.
