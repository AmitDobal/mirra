# Onboarding r3: fewer words, a coach character, motion

**Status:** research (2026-11-05). Not yet decided by PM. Needs Stitch screens before anyone builds it (design SoT rule).
**Problem (user):** onboarding has too much text and confuses people. They want fewer words, strong motion and possibly a character.
**Inputs:** `onboarding-v2-motion.md` (branch `arch/round3`), `motion/README.md` (branch `design/motion-r3`), Stitch S01–S14 and S43, `kinetic_performance/DESIGN.md`.
**Screenshots:** `assets/onboarding-r3/` (18 JPG, about 1.3 MB). All come from public pages. No logins were used.

## 1. What is wrong today (measured on the Stitch exports)

Visible words per screen, excluding icon names: S04 66, S05 53, S06 75, S08 71, S09b 73, S11 60, S12 113.

- S05 asks **4 questions on one screen**: sex, age, height and weight. It also has a 15-word explainer and a privacy card.
- Every quiz screen has a "why we ask" subtitle in engine-speak, for example "calibrates calorie burns, recovery splits and baseline energy output".
- The header says "STEP 3/8", but the real flow has 12 quiz steps. S09b even says "STEP 9/10".
- S11 shows jargon like "SYNTH", "Microcycle Ingest" and "VO2 RECOVERY".

The fix is not "fewer screens". It is **fewer words per screen and one decision per screen**. Each screen should take 2–4 seconds to answer.

## 2. Top takeaways from the references

1. **The character asks the question.** Duolingo (dark mode) puts the owl top-left with a speech bubble that holds the question: "What's your daily learning goal?". The answers are big rows with an icon and one label. There is no subtitle. It also sets the length up front: "Just 7 quick questions before we start your first lesson!" (`duolingo-showcase.jpg`). Source: https://screensdesign.com/showcase/duolingo-language-lessons
2. **The character reacts and evolves.** In Finch the pet sits centre-stage above each question. Choosing an egg and hatching it makes the user invested before any form field (36 onboarding steps, `finch-showcase.jpg`). https://screensdesign.com/showcase/finch-self-care-pet · Opal's gem grows "brighter, more vibrant" as the user progresses: https://opal.so/blog/the-milestone-reveal-moment
3. **Visual answers beat words.** Cal AI's pace slider uses sloth, hare and cheetah icons plus one live result line: "You will reach your goal in 2 months" (`calai-showcase.jpg`). MacroFactor uses ↓ ↑ — ? arrows for weight trend (`macrofactor-showcase.jpg`). Strava picks a sport from an icon row. https://screensdesign.com/showcase/cal-ai-calorie-tracker · https://screensdesign.com/showcase/macrofactor-macro-tracker
4. **Give something back every 2–3 questions.** Opal follows the screen-time question with one huge number ("31 years"). Fitbod shows "37% Stronger" with a projection chart. Noom shows "2x" with a bar (`opal-`, `fitbod-`, `noom-showcase.jpg`). Darius Mora's formula is "two or three questions, then something back: a stat, a result, a piece of her own answer reflected at her". https://www.youtube.com/watch?v=xto3WiZGq3Q
5. **Long can still convert, if it is fast.** Onboarding lengths on ScreensDesign: Noom 77 steps, Lose It! 85, Duolingo 52, MacroFactor 47, Finch 36, Cal AI 28, Fitbod 14, Strava 8, Ladder 4. RevenueCat counts up to 113 screens in Noom's web funnel: https://www.revenuecat.com/blog/growth/web-to-app-onboarding-funnel. Boredom kills a funnel, length does not. Cut words, not necessarily steps.
6. **Show value before the account.** Duolingo runs the first lesson before signup. Appcues credits that with about +20% DAU (secondhand figure): https://www.appcues.com/blog/the-10-best-user-onboarding-experiences · https://taplytics.com/blog/duolingo-ab-test-onboarding. Mirra already does this: auth comes after week-reveal.
7. **A character is a state machine, not a set of clips.** Duolingo drives each character with pose states plus mouth states that run in parallel. Idle has head nods, blinks and brow moves. Right/wrong reactions are final states: https://blog.duolingo.com/world-character-visemes/. Their Lily character blends 8 head × 8 body loops into 64+ idle variations so it never looks repetitive. Her "thinking" state covers processing delays, and the file is under 1 MB: https://rive.app/blog/duolingo-s-ai-powered-video-call-brings-lily-to-life. The Dribbble state-graph shot shows the same idea (idle → jump / celebrate / sleep, `dribbble-fitness-mascot.jpg`).
8. **Restraint keeps it premium.** Headspace builds its character from simple shapes, with a face made of two arcs, and pairs every screen with one short phrase ("Breathe out", `headspace-showcase.jpg`). One designer's teardown names the old 6-minute onboarding that mixed cartoons with photo promos as a problem: https://jenniferqian.cargo.site/headspace-redesign-1. Raw Studio reports a 38% drop-off across Headspace's onboarding: https://raw.studio/blog/how-headspace-designs-for-mindfulness/
9. **Common UX rules** across sources: one input per screen, a visible progress bar, skips on non-essential steps, and prefilled defaults. https://www.lowcode.agency/blog/mobile-onboarding-best-practices · https://www.netguru.com/blog/mobile-app-onboarding · Fitbod lets users weight muscle groups and explains how that changes the plan, which builds trust: https://screensdesign.com/apps/fitbod-gym-fitness-planner/?vs=57773

## 3. YouTube: Claude Code + HyperFrames / motion / onboarding

Method: searched YouTube with yt-dlp. Subtitle downloads failed: yt-dlp and agent-reach both got HTTP 429, and the in-page transcript call returned FAILED_PRECONDITION. So the notes below come from each video's title, description, chapters and linked repos or prompts, plus third-party written summaries. They do **not** come from full transcripts.

| Video | Techniques worth copying |
| --- | --- |
| Andy Lo, "I Built This Entire Launch Video With Claude Code + HyperFrames" (2026-09) https://www.youtube.com/watch?v=LIM3P4rWG2U | Two prep prompts, then **4 prompts = 4 phases**: Plan, Foundation + Acts 1–2, Act 3, Acts 4–5. Script the piece as five "acts" before any code. |
| Maciej Dziuba, "Hyperframes + Claude Code = The Most Powerful Editing Workflow" (2026-06) https://www.youtube.com/watch?v=MiFtKv8bF1M | Basic prompt → local preview → own assets → **style from a reference image** → targeted revisions → logos and icons → keyframe editor → **write your own skill**. Editing vocabulary (ease, hold, match cut) gets better results than vague asks. |
| Seb Moska, "How to Create Motion Graphics with HyperFrames (Claude Code)" (2026-10) https://www.youtube.com/watch?v=1AmjZxemaBY | Write a 10-second brief with depth and parallax layers. Give feedback as specific fixes ("raise contrast", "make the landing easier to read"). In the author's test, Claude Opus beat Codex on scene richness. |
| HeyGen, "Hyperframes Tutorial for Beginners" (2026-06) https://www.youtube.com/watch?v=IDkycf5vfhI | Stack: HTML/CSS + GSAP + FFmpeg, deterministic frames. Docs: https://hyperframes.heygen.com/introduction (`hyperframes-intro.jpg`) |
| Reliablesoft, "How to Create Motion Graphics With AI (Claude + HyperFrames)" (2026-08) https://www.youtube.com/watch?v=DJnnHFaHWH4 | Use the registry's 100+ ready blocks instead of hand-building. Drive a whole sequence from an SRT file. Templates cut tokens. |
| "Hyperframes: Edit and Create Videos With AI (Full Guide)" (summary) https://videohighlight.com/v/GBlJEJUlUmg | `doctor` → init → preview → **lint** → draft render → final render. Never animate a video element's width or height. Never call `video.play()`. Put `class="clip"` on every clip. Use little backdrop-blur. About 200k tokens for 88 s at max effort, so split big pieces. |
| Written guide: https://claudecodeformarketers.com/blog/motion-graphics-with-hyperframes/ | Ask Claude for a build plan before it builds. Change one thing per revision. A blur can flicker as a dark band in the render but not in the preview. Fix: `render --workers 1`. |
| Adam Lyttle, "AI replaced Lottie animations in my app" (2026-02) https://www.youtube.com/watch?v=gi-y_O5v1FQ | **Character = one clip per state** (idle, dancing, levelUp, gameOver). Preload all of them and swap on a `state` enum, with a guard so a late load cannot overwrite a newer state. Code: https://github.com/adamlyttleapps/CharacterView |
| AnumCodes, "Create an Animated Mascot for your App in 10 minutes" (2025-12) https://www.youtube.com/watch?v=A4sV3DuCVrY | Generate the mascot, animate it to video, then convert to a loop with an ffmpeg script: https://github.com/Amian/VideoTools |
| Adam Lyttle, "I made a Claude Skill that builds app onboarding" (2026-04) https://www.youtube.com/watch?v=at94PruxNdo | 14-screen framework: welcome, goal, pains, proof, swipe cards, personalised solution, preferences, permission priming, **processing moment**, **app demo**, value, account gate, paywall. Repo: https://github.com/adamlyttleapps/claude-skill-app-onboarding-questionnaire |
| Darius Mora, "Claude Code Built My App's Onboarding" (2026-09) https://www.youtube.com/watch?v=xto3WiZGq3Q | Count the screens of the top 5 competitors, then rebuild with Claude Code. Use a 2–3 questions → reflect-back rhythm. |
| Tim Gabe, "The Secret Behind Weirdly Addictive Apps" https://www.youtube.com/watch?v=Du2lkZ_cux8 | Duolingo case study on delight and emotional feedback loops: every action gets a felt reaction. |
| Rive, "Build Interactive Characters in Rive" https://www.youtube.com/watch?v=-vuQvvFiR8s | Characters driven by inputs through a state machine. We cannot use Rive (not in Expo Go 58), but the input model carries over. |

**What this means for Mirra's pipeline:** our `motion/` setup already follows the good practice (tokens as CSS variables, seeded randomness, seamless-loop checks). To add a character:
1. Write a `mirra-character` skill holding the geometry, tokens and the state list.
2. Plan the clip as acts, one prompt per phase.
3. Lint, then do a draft render.
4. Make one targeted change per revision.

## 4. Character concepts (original, built from tokens)

Concept sheet: `assets/onboarding-r3/mirra-character-concepts.jpg`. Shared rules for all three:
- no mouth, no limbs, no gender
- lime is the body, lavender is the accent
- ease with `power3.out` / `expo.out`

The v2 spec bans "bounce, elastic" and "particles or confetti". **Proposed exception for the character only:** squash and stretch of at most 6% with no overshoot past 1.04 scale. The ban on confetti stays.

### A. Volt (orb): recommended
- **Look:** a `primary-fixed` lime capsule (`rounded-full`, the same pill as the CTA) with two `on-primary-fixed` capsule eyes. A soft contact shadow sits beneath it. It feels like a sibling of the progress bar and the CTA.
- **Personality:** a calm, sure, dry-humoured coach. It never talks much. It "listens" by looking at what you tap.
- **States:**
  - idle: 4 s breathe at 2% scale, blink every 3–6 s (seeded).
  - cheer: 120 ms anticipation squash, 8 pt hop, eyes turn into ^ ^ arcs.
  - think/loading: tilts −8°, eyes look up, three lavender dots pulse. This doubles as the S11 loader.
  - celebrate: a lime ring draws around it, then a lavender ring echoes (S43 commit, tier-up).
  - nudge: leans 6°, eyes glance toward the CTA or the unanswered option, and a lavender arrow appears. Fires after 6 s of no input.
- **Reacts to goal (S03):**
  - lose fat: stretches tall and slim and leaves a descending curve.
  - build muscle: widens with a flex-squash, and 3 bars rise behind it.
  - recomp: the body splits into lime and lavender halves that swap.
  - get stronger: lands heavy with a ground shock line.
  - get consistent: rocks like a metronome while week dots tick.
  - These match the existing goal-tile glyphs, so the tiles and Volt tell one story.
- **Reacts to sex (S05):** Volt itself never changes. It nods once and the answer chip confirms. Sex only changes the imagery downstream (v2 §2.4). This keeps "prefer not" from feeling penalised.
- **Reacts to age, experience and pace:**
  - On the age wheel, Volt's eyes track the number. For a minor, Volt gives a gentle nod and the aggressive pace is hidden.
  - Experience: the eyes go from sleepy (new) to focused (3+ years), and a small badge appears.
  - Pace slider: Volt walks, jogs or sprints in place, using eyes and lean only. This is Cal AI's idea built with our own character.
- **Beyond onboarding:** coach chat avatar, rest timer (breathe), streak nudge, empty states, tier-up.

### B. Arc (kinetic spark)
A faceless lime light line, the same energy line the splash sting already uses. Its expression comes from shape: a slow wave, a burst, a coil, a pulse spike, an arrow dart. It is the most premium and abstract option and the cheapest to fit into existing clips. The downside: users read emotion poorly from it, it cannot "look" at an option, and nudges read as UI arrows rather than a coach.

### C. Stride (line athlete)
A single-stroke figure that can demonstrate moves. The downsides:
- it implies a body before sex is asked
- it competes with the photo cards
- it breaks the v2 rule "no people in clips"
- it drifts toward stick-figure clip-art

Use it only inside exercise demos, never as the guide.

**Recommendation: A (Volt), born from B.** The splash sting's energy line contracts into Volt. Arc becomes Volt's "travel" form between screens. Volt stays in the same top-left slot on every quiz screen, the way Duolingo's slot works. Because of that, a native slide transition looks like Volt staying put while the content changes.

## 5. Build: HyperFrames vs in-app

The constraint is Expo Go 58: no Rive, no Lottie, no Skia (v2 §0). So the interactive character has to be **react-native-svg + Reanimated 4**.

| Need | Tech | Notes |
| --- | --- | --- |
| Splash sting: spark → Volt forms | HyperFrames MP4, once | Extends `splash_sting`. The last frame equals Volt's idle pose, which hands off to the live component with no pop. |
| Welcome hero: Volt waves, the week assembles | HyperFrames MP4 loop | Background baked to `surface`. No text in the clip. |
| Generating (S11): Volt thinks, blocks stack | HF loop as ambient + live Volt "think" | Real job status drives 2–3 word lines. |
| Quiz reactions: look-at, nod, cheer, goal moves, nudge | **Reanimated + SVG** | They must respond to taps within 16 ms. Video cannot do that. |
| Commit / tier-up celebrate | Reanimated ring + optional HF `tier-sweep` | Keep data and colour in-app. |

**One geometry, two runtimes.** Write `volt.geometry.json` once: body w/h/r, eye w/h/gap, ring radii and token names. Both of these read it:
- the HyperFrames composition, as inline SVG plus a GSAP paused timeline;
- `<Volt state lookAt goal />` in RN.

**RN component sketch:**
- Shared values: `eyeScaleY`, `lookX/Y`, `bodySX/SY`, `tilt`, `hopY`, `ringProgress`.
- `useVoltMachine(state)` maps each state to `withSequence` / `withTiming` recipes.
- Idle runs on `withRepeat`. Blink uses seeded delays.
- Reduced motion: static idle pose plus eye changes only.
- Haptics: `selection` on look and nod, `success` on celebrate.
- Under 250 lines across 2–3 files (`Volt.tsx`, `volt-machine.ts`, `volt-geometry.ts`).

**HyperFrames prompt recipe** (from §3):
1. "Read `volt.geometry.json` and `motion/_shared/kinetic.css`. Plan the clip as 3 acts with timings. Don't build yet."
2. "Build act 1 only."
3. Lint, then render a draft and grab frames at 0 / mid / end.
4. One fix per message.
5. Do the seam check, then the final render.

## 6. Minimal-text rules (proposed lint for Stitch and copy review)

- **One question per screen.** A numeric pair (height and weight) only counts as one if it is a single "your build" ruler screen with prefilled defaults.
- **Word budget per screen:**
  - question: 4 words max
  - Volt bubble: optional, 8 words max
  - option label: 2 words max
  - CTA: 2 words max
  - total: 15 words max, not counting numbers and units
- No "why we ask" subtitles. If trust is needed, add a lavender ⓘ that opens a one-line sheet.
- **Single-select auto-advances** about 350 ms after Volt's reaction, with no Continue button. Show a Continue CTA only for multi-select, numeric and optional screens.
- **Tap targets:** answer rows at least 64 pt high. Tiles at least 104 pt in a 2-column grid. Rulers and wheels use a `display-metric` number.
- **Visual answers:** every option gets an icon or tile visual. Pace uses Volt's walk, jog or sprint.
- **Progress:** a segmented bar in 3 chapters (You · Training · Plan), with no "STEP x/8" text. Its length comes from the flow resolver (v2 §2.2). Volt sits at the bar's leading edge on chapter changes.
- **Reflect back every 2–3 screens:** a one-line, one-number payoff in Volt's bubble, e.g. "Recomp: same scale, new shape." or "4 days. Perfect."
- **Defer non-plan questions:** diet, cuisine, lifestyle notes, trainer persona, mirror selfie and focus areas move to "Day 1" cards in Home or coach chat (progressive profiling). The plan generator uses defaults until then. This needs PM sign-off (it changes `funnel-steps`).

## 7. Storyboard (12 screens, adaptive)

Words shown are the full on-screen copy, excluding option labels.

| # | Screen | On-screen copy | Answers (visual) | Volt | Shown when / variant |
| --- | --- | --- | --- | --- | --- |
| 0 | Splash | `MIRRA` | none | spark → Volt forms (HF) | always |
| 1 | Hello | "I'm Volt. Your coach." · CTA "Let's go" · "Takes 60 seconds." | none | wave, then idle (HF loop) | always |
| 2 | Goal | "What's the goal?" | 5 tiles with goal loops: Lose fat · Build muscle · Recomp · Get stronger · Consistency | goal-specific move on tap | always (asked before sex, neutral) |
| 3 | You | "You are…" | 3 chips: Female · Male · Skip | single nod | always |
| 4 | Age | "Age?" | wheel, big number | eyes track the value | always; minor sets ageBand guards |
| 5 | Build | "Your build" | two rulers, prefilled by sex; unit toggle | glances at whichever ruler moves | always |
| 6 | Target | down "Goal weight?" · up "Goal weight?" · hold "Hold steady?" | ruler + pace icons (walk/jog/sprint); live "≈ Mar 12" | walks, jogs or sprints with pace | lose_fat / build_muscle / recomp; pace hidden for hold and minors |
| 6b | Baseline | "Best recent lift?" | lift tile + weight × reps; "Not sure" | think → cheer | performance and exp ≠ new |
| 7 | Look | "Which look?" | 4–5 image tiles, order by sex (v2 §2.4) | cheer on pick | goal ≠ consistent |
| 8 | Level | "Lifting experience?" | 4 tiles: New · Months · 1–2 yrs · 3+ yrs | eyes sleepy → focused | always |
| 9 | Where | "Where do you train?" | 3 big tiles: Gym · Home kit · No kit (sets the equipment preset) | nod | always; details editable later |
| 10 | Days | "Which days?" | tap week dots; minutes chips 30/45/60, default by exp/age | ticks each day; "4 days. Perfect." | always |
| 11 | Building | "Building your week" + one live 2–3 word status | none | think (HF bg + live Volt) | always, not counted in progress |
| 12 | Your week | "Your week is ready." → hold "I'm in" | day strip, 1 hero card, timeline teaser (S43 mode) | celebrate ring on commit | always; S43 copy by goal |

After 12: auth (S14) and paywall (S13). Volt appears small in the corner with the save-plan line. Screen counts:
- lose_fat / female / adult: 11 quiz screens (2–10, with 6)
- performance / male / experienced: 11 (6b instead of 6)
- consistent / skip / new / 16: 8

Words per screen drop from 53–113 to at most 15. Example comparison: S05 today has 53 words for 4 questions; after the change it becomes screens 3–5 with 2–3 words each.

## 8. Next steps (for PM to dispatch)

1. Get a PM decision on deferring the non-plan questions (§6) and on the squash exception for the character (§4).
2. Stitch: draw Volt (5 states). Redraw S03–S10 to the §6 budget. Add S01b (Volt splash end frame) and S02e (Hello).
3. Motion ticket: `volt.geometry.json` + HF `splash_sting_v2` and `welcome_volt` loops (budget: under 300 KB each).
4. Mobile ticket: `<Volt>` with Reanimated + SVG, state machine and reduced-motion handling. Wire it into the quiz header slot.
5. Analytics: `onboarding_step_viewed/completed` per screen (see `learnings-symmetry-video.md`). Then A/B test Volt against no Volt on completion rate and time per screen.

**Screenshots in `assets/onboarding-r3/`:**
- app showcases: `duolingo-`, `finch-`, `opal-`, `fitbod-`, `noom-`, `headspace-`, `calm-`, `ladder-`, `strava-`, `macrofactor-`, `loseit-`, `calai-showcase.jpg`
- character references: `dribbble-fitness-mascot.jpg`, `dribbble-onboarding-character.jpg`
- articles and docs: `rive-duolingo-lily.jpg`, `duolingo-visemes-blog.jpg`, `hyperframes-intro.jpg`
- original concept sheet: `mirra-character-concepts.jpg`
