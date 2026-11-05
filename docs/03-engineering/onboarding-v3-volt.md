# Onboarding v3: Volt, one question per screen, give-backs

**Status:** architecture for AMI-192..198 + AMI-191 rescope (2026-11-05). **Inputs:** research `docs/01-research/onboarding-character-motion.md` (+ `assets/onboarding-r3/`), `onboarding-v2-motion.md` (flow engine, motion pipeline, still valid unless changed here), flow engine `features/onboarding/flow/*` (AMI-186), screens `app/(onboarding)/*` (AMI-189/190), Stitch S01–S14 + S01b–S43b, `kinetic_performance/DESIGN.md`, `src/motion/clips.generated.ts`, `ui/motion/*`, `lib/haptics.ts`.
**Rules:** Stitch is UI truth (the v3 exports listed in §2), tokens only, `sx()`/StyleSheet, files ≤300 lines, Expo Go 58 only (no Rive, Lottie, Skia), Zod contracts unchanged.

## 0. Locked decisions (user)

- **Character = Volt.** Lime capsule orb (`primary-fixed`), two dark capsule eyes (`on-primary-fixed`), no mouth, limbs or gender. States: `idle`, `cheer`, `think`, `celebrate`, `nudge`. Born from the splash energy line. Squash and stretch ≤6 %, scale never past 1.04, no confetti.
- **Keep every question.** Diet, cuisine, lifestyle, trainer pick and mirror selfie stay in onboarding. Nothing moves to "Day 1" cards.
- **Cut words, not questions.** ≤15 words per screen. Volt asks the question in a short bubble. No titles, subtitles or "why we ask" lines.
- **One question per screen.** S05 splits into sex, age, height and weight. Combined screens also split (§1.2).
- **Visual answers** (icon tiles, rulers, wheels, photos, anatomy), **single pick auto-advances**, a **give-back every 2–4 questions**, a **true-count header in 3 sections**, adaptive goal / sex / age variants kept.

**Word rule (lint, AMI-194 test):** count the Volt bubble, helper lines and buttons. Option labels (≤2 words each), numbers, units, header chrome and legal lines are not counted. Max 15.

## 1. Flow v3

### 1.1 Sections and order (`FLOW_VERSION = "onb-v3"`)
`R*` rows are give-backs (§3): `kind: "reflect"`, not counted in the total, header hidden.

| Section | Steps in table order (`when` in brackets) |
| --- | --- |
| **YOU** | goal · experience · `R0 rhythm` · sex · age · height · weight · `R1 burn` · target [lose/build/recomp] · pace [lose/build, age ≥18] · `R2 target` [lose/build/recomp] · physique [≠consistent] · focus [≠consistent] · `R3 look` [≠consistent] |
| **TRAINING** | baseline [performance, exp ≠ new] · equipment · days · session · `R4 week` · lifestyle · cycle [female] |
| **PLAN** | diet · avoid · `R5 fuel` · cuisine · trainer · mirror [age ≥18] |

Totals: lose_fat / female / months / 29 → **20** (10·5·5). performance / male / 1–2 yrs → **18** (8·5·5). recomp / male → 19 (target, no pace). consistent / prefer_not / new / 16 → **14** (6·4·4). Longest run of questions without a give-back: 4.

### 1.2 Engine changes (AMI-194, pure, tested)
- `QUIZ_STEP_IDS`: `body-stats` → `sex`, `age`, `height`, `weight`; `target` → `target` + `pace`; `physique` → `physique` + `focus`; `schedule` → `days` (route `schedule` kept) + `session`; `lifestyle` → `lifestyle` + `cycle`; `diet` → `diet` + `avoid`. Same answer fields; `owns` moves with the field (`pace` owned by `pace`, `focusAreas` by `focus`, `cycleAware` by `cycle`).
- Rows gain `section: "you" | "training" | "plan"` and `kind: "question" | "reflect"`. `resolveQuiz` counts questions only; `sectionsOf(answers)` returns `[{ id, size, done }]` for the header. Reflect rows route to `/(onboarding)/reflect/[id]`.
- `pace.when = { goals: ["lose_fat","build_muscle"], minAge: 18 }`. Minors keep `steady` through `allowedPace` (unchanged).
- Navigation: question → `router.push(reflect)`; reflect → `router.replace(nextQuestion)`, so Back from the next question skips the give-back.
- `useAutoAdvance(stepId)`: on pick → `haptics.select()` → Volt `cheer` → `flow.next()` after **350 ms**. A second tap inside the window is ignored; leaving the screen cancels the timer. Back onto an auto screen shows the old pick; tapping it again advances.
- `normalize.ts` unchanged. `flowVersion` sent as `onb-v3`. No contract or D1 change: lifestyle and avoid chips append phrases to the existing `lifestyleNotes` / `foodsToAvoid` strings.

### 1.3 Header v3 (`FlowHeader`, Stitch S03c)
Back button (40 pt) · three pill segments (6 pt, 4 pt gaps, widths ∝ visible questions per section, lime fill per section) · counter `n/N` (label-md). Under the bar, caps `YOU` `TRAINING` `PLAN`, current one lime. `N` is `resolveQuiz().total`; segment sizes re-animate when an answer changes the path (320 ms ease-out cubic, existing). Screen reader: `progressbar`, "Question 7 of 20, You". Hidden on reflect, brand and post-quiz screens.

## 2. Storyboard (every screen)

Volt column: state on arrival → reaction. Auto = single pick advances, no CTA. Asset = HyperFrames clip id or `live` (in-app `<Volt>`). Path for numbers: lose_fat / female / 29.

| Stitch v3 | Route | Volt | Bubble (exact) | Answer UI | Auto | Variants | Asset | Words |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| s01c_splash_volt | splash | forms from line → idle | none (`MIRRA` wordmark) | none | timer 2.4 s | none | `volt-splash` | 1 |
| s02e_welcome_volt | welcome | idle loop | Hi, I'm Volt. Your coach. | CTA `Let's go` · `I have an account` | no | none | `volt-welcome` | 11 |
| s03c_goal_volt | goal | idle → cheer + goal flavor | What's the goal? | 5 icon tiles | yes | none | live | 3 |
| s04c_experience_volt | experience | idle → eyes sleepy→focused, cheer | How long have you lifted? | 4 rows, signal-bar glyph | yes | none | live | 5 |
| s05r_reflect_rhythm | reflect/rhythm | center, cheer | — big `3 days` · "a week to start. Tweak anytime." | none | 2.4 s | days from `scheduleDefault` | live | 6 |
| s05c_sex_volt | sex | idle → single nod (no cheer) | Your sex, for the math? | 3 rows (♀ ♂ dashed) | yes | none | live | 5 |
| s05d_age_volt | age | eyes track value | How old are you? | wheel, display-lg | no | minor → pace hidden, mirror hidden | live | 5 |
| s05e_height_volt | height | eyes glance at ruler | How tall are you? | ruler + ft/cm | no | default by sex | live | 5 |
| s05f_weight_volt | weight | eyes glance at ruler | What do you weigh today? | ruler + lb/kg | no | default by sex | live | 6 |
| s05s_reflect_burn | reflect/burn | center, think → cheer | — big `1,460 kcal` · "Your body burns this at rest." | none | 2.4 s | `bmr()` from contracts, rounded to 10 | live | 6 |
| s06e_target_volt | target | idle | Goal weight? | ruler + delta pill, `Skip` | no | down / up; hold: "Stay near 158 lb?" + ±band | live | 4 |
| s06f_pace_volt | pace | idle → walk / sprint lean | How fast? | 2 tiles + engine ETA each | yes | hidden for hold and minors | live | 2 |
| s06r_reflect_target | reflect/target | center, cheer | — big `Feb 25` · "Projected for −13 lb, steady pace." | mini curve | 2.4 s | hold `±3 lb` "Same scale. New shape."; skipped `Steady` "No number. We'll watch the trend." | live | 4 |
| s06g_physique_volt | physique | idle → cheer | Which look are you after? | 5 photo tiles, `Skip` | yes | photos + order by sex (`physiqueOrder`), mixed for prefer_not | live | 6 |
| s06h_focus_volt | focus | eyes follow taps | Any areas to focus? | tappable anatomy + chips (max 3) | no | figure + chip order by sex (`focusAreaOrder`) | live | 6 |
| s06s_reflect_look | reflect/look | center, cheer | — `Legs · Core · Arms` · "Extra volume goes here." | figure echo | 2.4 s | none picked: "Balanced. Every muscle." | live | 7 |
| s06i_baseline_volt | strength-baseline | think → cheer on value | Know a recent lift? | lift chips + weight / reps steppers, `Not sure` | no | performance only | live | 7 |
| s07c_equipment_volt | equipment | idle | What can you train with? | 8 icon tiles, multi | no | none | live | 6 |
| s08c_days_volt | schedule | ticks each day | Which days work? | 7 day circles, prefilled | no | default by exp/goal/age | live | 4 |
| s08d_session_volt | session | idle → cheer | How long per workout? | 4 ring tiles 20/30/45/60 | yes | default; minors/seniors cap 45 | live | 4 |
| s08r_reflect_week | reflect/week | center, cheer | — big `180 min a week` · "4 workouts, 45 min each." | week pills | 2.4 s | none | live | 4 |
| s09d_lifestyle_volt | lifestyle | idle | Anything about your days? | 7 chips + text, `Skip` | no | placeholder by goal | live | 9 |
| s09e_cycle_volt | cycle | idle → nod | Flex workouts to your cycle? Nothing's tracked. | Yes / No tiles | yes | female only | live | 7 |
| s09f_diet_volt | diet | idle | How do you eat? | 7 icon tiles, multi | no | none | live | 5 |
| s09g_avoid_volt | avoid | idle | Anything you won't eat? | 9 chips (Other → text), `Nothing` | no | none | live | 6 |
| s09r_reflect_fuel | reflect/fuel | center, cheer | — big `High protein` · "No peanuts. Noted." | none | 2.4 s | none picked: `Anything goes` "Everything's on the menu." | live | 5 |
| s09h_cuisine_volt | cuisine | idle | What food do you love? | 10 icon tiles, multi (Other → text) | no | none | live | 6 |
| s09i_trainer_volt | trainer | cheer on pick | How should I talk to you? | 6 persona cards + sample-line strip | no | none | live | 13 |
| s10c_mirror_volt | mirror | idle → cheer on capture | Snap a starting photo? | camera card, `Take photo`, `Skip` | no | adults only | live | 10 |
| s11c_generating_volt | generating | think | — "Building your week" + live 2–3 word status | progress pill | job | status by goal | `volt-think` | 6 |
| s12c_week_reveal_volt | week-reveal | cheer on arrival | Your week is ready. | day strip, hero + 2 workout rows | no | sub copy dropped | live | 8 |
| s43c_commit_volt | timeline | idle → celebrate on commit | Feb 25. Here's the path. | chart + hold to commit | no | S43b modes (§6) | live + `volt-celebrate` | 12 |
| s14c_auth_volt | auth | idle | Save your plan? | plan card, Apple, Google, legal | no | none | live | 11 |

Copy changes riding along: goal labels drop their hints; physique labels shorten to `Toned`, `Lean & cut`, `Athletic`, `Strong`, `Muscular`; diet `No preference` displays `Anything` (id unchanged); experience `Some months` → `Months`; pace `Aggressive` displays `Faster`. Paywall S13 is unchanged (pricing and renewal terms are required text) and shows no Volt.

## 3. Give-backs

One big number or line, built only from the user's answers or existing engines; never an invented stat. Center spot, Volt cheers, header hidden, auto-advance after **2.4 s**, tap anywhere skips, `accessibilityLiveRegion="polite"` reads the line. Reduced motion: same screen, no Volt motion.

| Id | After | Big line | Source |
| --- | --- | --- | --- |
| R0 rhythm | experience | `{n} days` | `scheduleDefault(ctx)` day count |
| R1 burn | weight | `{bmr} kcal` | `bmr(sex, age, heightCm, weightKg)` (`@mirra/contracts`), `prefer_not` = engine `unspecified` |
| R2 target | pace (or target for hold) | ETA date / `±band` | `previewGoal` (`use-goal-preview.ts`) |
| R3 look | focus | picked areas | answers + `AnatomyFigure` |
| R4 week | session | `{days × min} min a week` | answers |
| R5 fuel | avoid | first diet label + avoid echo | answers |

Generating (S11c) and week reveal (S12c) are the final give-backs.

## 4. Volt architecture

### 4.1 One spec, two runtimes
`apps/mobile/src/features/volt/volt-spec.ts` is the single source of truth: **data only, no imports**, erasable TypeScript only, so plain Node 26 can import it.
```ts
export const VOLT_SPEC = {
  viewBox: { w: 100, h: 128 },
  body:   { x: 10, y: 4, w: 80, h: 100, r: 40, fill: "primary-fixed" },
  eyes:   { w: 10, h: 22, r: 5, gap: 18, cy: 42, fill: "on-primary-fixed", happyArc: { w: 14, h: 7, stroke: 5 } },
  shadow: { cx: 50, cy: 120, rx: 28, ry: 4, fill: "surface-container-lowest" },
  rings:  { lime: { r: 64, stroke: 3, color: "primary-fixed" }, echo: { r: 74, stroke: 2, color: "secondary" } },
  dots:   { r: 3.5, gap: 10, color: "secondary" },  arrow: { len: 18, stroke: 2, color: "secondary" },
  sizes:  { sm: 32, md: 60, lg: 120 },              // rendered height in pt
  limits: { squash: 0.06, scaleMax: 1.04, lookMax: 6, tiltDeg: 8, leanDeg: 6, hop: 8 },
  timing: { breatheMs: 4000, breathe: 0.02, blinkMinMs: 3000, blinkMaxMs: 6000, blinkMs: 140,
            anticipateMs: 120, hopMs: 260, ringMs: 360, echoDelayMs: 120, thinkDotMs: 900,
            nudgeAfterMs: 6000, autoAdvanceMs: 350, reflectMs: 2400 },
  ease:   { out: [0.16, 1, 0.3, 1], soft: [0.33, 1, 0.68, 1] },  // expo.out, power3.out
  seed: 7,
  states: ["idle", "cheer", "think", "celebrate", "nudge"],
  flavors: { lose_fat: { sx: 0.95, sy: 1.05 }, build_muscle: { sx: 1.06, sy: 0.95 },
             recomp: { split: true }, performance: { land: true }, consistent: { rock: 4 } },
} as const;
```
Colours are **token names**, never hex. (a) **HyperFrames:** `scripts/motion/volt-spec.mjs` imports the file and writes `motion/_shared/volt-spec.js` (`window.VoltSpec`); `render.mjs --check` fails when it is stale. Clips draw Volt as inline SVG from `VoltSpec` + `kinetic.css` vars on one paused GSAP timeline. (b) **App:** `<Volt>` builds the same SVG from `VOLT_SPEC` + `color` tokens. A test checks every colour name exists in `theme/tokens`.

### 4.2 In-app component (Reanimated 4 + react-native-svg, both installed)
Files (`features/volt/`, each <150 lines): `volt-spec.ts`, `volt-machine.ts` (pure state reducer + recipes, `node --test`), `Volt.tsx` (SVG + animated props), `volt-store.ts` (zustand: `state`, `flavor`, `look`, `slot`, `token`), `VoltHost.tsx` (one persistent instance), `use-volt-scene.ts`, `index.ts`.
- **API:** `<Volt state size look flavor />` for static uses; screens use `useVoltScene({ slot, state, nudge })` and `volt.react("cheer", flavor?)`, `volt.lookAt({ x, y })`.
- **Shared values (≤8):** `bodySX`, `bodySY`, `hopY`, `tilt`, `eyeLX/eyeLY` (look), `eyeScaleY` (blink / happy morph), `ring`. One `useAnimatedProps` per SVG group (body, eyes, rings).
- **State machine:** `idle` loops (breathe 2 %, seeded blink 3–6 s). `cheer`, `celebrate`, `nudge` are one-shots that end in `idle`. `think` holds until replaced. Priority when two arrive in one frame: celebrate > cheer > nudge > think > idle.
- **Late-load guard:** every transition bumps `token`. Completion callbacks (`withTiming` → `runOnJS`, clip `onFirstFrame`, timers) carry their token and are dropped if it is stale, so a slow callback can never overwrite a newer state.
- **Nudge:** once per screen, after 6 s with no input on an unanswered question. Eyes and arrow point at the first option or CTA. Never on reflect, brand or post-quiz screens.
- **Reduced motion** (`useReducedMotion`): static pose per state (happy eyes for cheer and celebrate, look-up for think, eyes-right for nudge, both rings drawn for celebrate). No breathe, blink, hop or ring draw. HF clips show posters.
- **Haptics:** `select()` on every pick, `success()` on celebrate. Nothing on idle, look or nudge.

### 4.3 Positioning (fixed spots)
- **Quiz spot (top-left):** x = 20 pt, y = header bottom + 20 pt, size `md` (48 × 60 pt). The bubble starts 12 pt to Volt's right, top-aligned, max width to the right margin. Used by every question, S12c, S43c, S14c.
- **Center spot:** size `lg` (96 × 120 pt), centred, top at 22 % of window height (18 % on reflect screens with a figure or chart, 14 % on R3). Used by reflect screens, S02e, S11c.
- `VoltHost` renders above the Stack in `_layout.tsx` (like `FlowHeader`), so native slides move the content while Volt stays put. Between spots it moves with one 320 ms `ease.out` translate + scale. Hidden while an HF clip that contains Volt is visible; the clip's last frame equals Volt's pose at the same rect, so the hand-off has no pop (host shows on the clip's last frame, clip unmounts one frame later).

### 4.4 Accessibility
- The orb is decorative: `accessible={false}`, hidden from VoiceOver and TalkBack.
- The **bubble lives in the screen content**, not in the host. It is the first element with `accessibilityRole="header"`, so the screen reader reads the question first on every push. Option tiles are `radio` (single) or `checkbox` (multi) with `accessibilityState.selected`.
- With a screen reader on (`AccessibilityInfo.isScreenReaderEnabled`), auto screens do not advance on pick; they show a `Next` button instead.
- Reflect lines use `accessibilityLiveRegion="polite"`; with a screen reader on, reflect screens wait for a tap instead of 2.4 s.
- Dynamic type: bubble text scales to 1.3× max; tiles grow, never truncate labels.

### 4.5 Performance budget
- `<Volt>`: one `Svg`, ≤10 nodes, ≤8 shared values, zero JS work per frame, ≤1 React render per state change. Idle loop paused when the screen is unfocused or the app is in the background.
- Pick → haptic within one frame; Volt reaction starts within 16 ms; push at 350 ms.
- Android `dumpsys gfxinfo` janky frames <5 % over a 20-step run on the API 36 emulator; iOS headless run has no dropped-frame warnings in Metro logs.
- HF Volt clips (720 px, 30 fps, H.264, muted): `volt-splash` ≤120 KB (2.2 s, once), `volt-welcome` ≤300 KB (4 s loop), `volt-think` ≤250 KB (3 s loop), `volt-celebrate` ≤150 KB (1.6 s, once), posters ≤35 KB. Motion total stays ≤2.5 MB (today 0.99 MB). The `goal-*` clips are no longer used by v3 and are removed by AMI-197 (−0.2 MB).
- No new dependencies.

## 5. Motion assets

| Clip | Screen | Ends on | Replaces |
| --- | --- | --- | --- |
| `volt-splash` | S01c | Volt idle (center lg) + `MIRRA` | `splash-sting` on S01 (asset kept until AMI-198 confirms) |
| `volt-welcome` | S02e | loop (Volt breathes, 7 day pills light) | `welcome-hero` |
| `volt-think` | S11c | loop (Volt tilts, day blocks stack) | `generating-blueprint` |
| `volt-celebrate` | S43c commit | Volt idle with rings faded | planned `CommitSuccess` ring |

Built on branch `design/volt-motion` (worktree `../mirra-volt`), ticket AMI-193. Same gates as v2 §4 (tokens only, no copy except the splash wordmark, seam SSIM ≥0.98, corner colour = slot token, byte budget).

## 6. AMI-191 with Volt (rescope)
- **S12c week reveal:** title and sub replaced by Volt (quiz spot, `cheer` on arrival) + bubble "Your week is ready."; stagger and `success()` stay; CTA `Looks good`; `Edit answers` link kept.
- **S43 timeline:** Volt quiz spot with a bubble per mode: `eta` "{date}. Here's the path."; `horizon` "Here's the path."; `hold` "Same scale. New shape."; strength `milestones` "Strength climbs first."; consistency "Show up. I'll keep count." Chart draw-on unchanged. Commit lines shorten to ≤7 words: lose_fat "{n} workouts a week. Log my meals."; build_muscle "… Hit my protein."; recomp "{n} workouts a week."; performance "… Log every set."; consistent "Show up {n} days this week."
- **Commit success:** `volt-celebrate` plays in the quiz spot (host hidden), `success()` haptic, then continue to auth. `CommitSuccess.tsx` is dropped. Reduced motion: poster for 600 ms, then continue.
- **Tier-up (S38):** unchanged, no Volt. Stitch S38 has no Volt, so adding one needs a new Stitch screen first.
- Waits for AMI-192 (host), AMI-193 (`volt-celebrate`), AMI-194 (copy + flow). Moves from wave 3 to wave 2.

## 7. Tickets and locks
See `docs/05-project-management/tickets/README.md` (AMI-192..198, AMI-191 rescoped). Wave 1: AMI-192 Volt component + spec, AMI-193 Volt clips, AMI-194 flow engine + shell + copy. Wave 2: AMI-195 YOU screens, AMI-196 TRAINING + PLAN screens, AMI-197 brand screens, AMI-191. Wave 3: AMI-198 headless E2E + audits. Locks and file ownership are listed there. Device checks are headless only (idb, Maestro, adb); never the host mouse.

## 8. Calls made
- Experience moves into YOU (right after goal) so R0 can show a real number early; baseline stays after experience (TRAINING).
- Header shows the true `n/N`. Research suggested hiding it; the user asked for a correct count, and the bug was a wrong count, not the number itself.
- Strength baseline asks one lift on screen (chips switch which). Up to 4 rows still fit the contract.
- Goal tiles drop the per-goal video; Volt's goal flavor replaces it.
- Auth gets Volt (S14c); paywall does not.
- Give-backs are separate screens, not overlays, so VoiceOver reads them and Back can skip them.
