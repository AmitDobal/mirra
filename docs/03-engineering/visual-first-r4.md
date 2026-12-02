# Visual-first redesign r4 (post-onboarding screens)

User feedback: "The Today home screen is exactly right. Design the other screens the same way: user friendly, very little text, more visuals a human understands at a glance, no confusion."

Scope: every signed-in screen except Today (reference, unchanged), the Exercise hub (AMI-200) and onboarding (AMI-192..198).
Every feature stays. Only hierarchy, copy and visuals change, plus three removals of fake or duplicate content (§8).
Stitch: `stitch/prompts/s50..s72_*_v3.md` → `stitch_mirra_ai_personal_trainer/s50..s72_*_v3/`. Tickets: AMI-202..215.

## 1. What makes Today work (the rules for every screen)

Reference: `docs/smoke/ami-164/sbs-today-9.jpg` (right) = shipped Today. Stitch `s40`/`s42` = header + focus card.

| # | Principle | On Today |
|---|---|---|
| P1 | **One hero, one job.** The lime card is the single most important thing and holds the primary CTA. | `TODAY'S FOCUS` · Push Day · Start Workout |
| P2 | **Number first.** Inside a card the biggest element is a number or a picture. Labels are caps, 1–2 words. Units are small. | `45m`, `2,800 kcal target` |
| P3 | **Pictures carry meaning.** Real photos (athlete, plate) as round thumbs or a right-side image. Icons replace label words. | Athlete thumb on Workout target, plate on Fuel target |
| P4 | **Four repeatable parts.** Lime hero card, stat tile (label, number, thin bar), rail card (thumb, title, lime sub), action row (thumb, number line, lime pill). | Hero, twin targets, routine rail, Fuel row |
| P5 | **Chips for state.** Status lives in small pills (streak flame, rank, check-in, protein), never in sentences. | `Spark`, flame `9`, `175g protein` |
| P6 | **Colour = meaning.** Lime = act / on track. Lavender = data / secondary status. Crimson = streak flame only. Tier colours only on badges and muscles. | Lime CTA, lavender protein chip |
| P7 | **Rhythm.** 20 pt margins, 12 pt gutters, 24 pt between sections, radius 24 cards, radius 32 hero, dark canvas, floating white tab pill. | — |
| P8 | **No sentence over 6 words.** Explanations go behind an `(i)` tap or go away. | Only `Due Sunday`-style subs |

Shared parts (AMI-202, `apps/mobile/src/ui/visual/`): `HeroCard`, `StatTile`, `RailCard`, `ActionRow`, `RingStat`, `PhotoThumb`, `IconTile`, `CountUpText`, `StepPips`. Screens compose these. They do not restyle cards locally.

## 2. Word budgets

Counted like `content/onboarding-v3/budget.ts`: visible words on the first 844 pt screen, excluding numbers, units, dates, status bar, tab pill and legal lines.
User content (meal names, the user's chat) is not counted. Chip labels are ≤2 words and are counted.
"Tokens" = every visible token in the export's `code.html`, numbers included, so before and after compare like for like. Exports without `code.html` are marked ≈ (counted from the PNG).
Budgets become constants in `src/content/visual-budget.ts` (AMI-202), and a unit test checks each screen's copy module.

| Screen | Stitch before | Tokens before | Tokens v3 | Word budget | Stitch v3 |
|---|---|---|---|---|---|
| Today (reference) | s40/s42 + app | ~40 words | — | keep | — |
| Fuel | s18 | 83 | 55 | 40 | s50 |
| Log meal | s19 | 78 | 29 | 22 | s51 |
| Meal scan (analyzing) | s19b | ≈30 | 3 | 4 | s52 |
| Meal result | s19b result | ≈110 | 45 | 24 | s53 |
| Nutrition history | s18b | ≈95 | 57 | 26 | s54 |
| Progress | s46 / s22 | 51 / 119 | 32 | 24 | s55 |
| Compare | s23 | 96 | 13 | 8 | s56 |
| Goal | s44 | 132 | 61 | 30 | s57 |
| Strength map | s34 | 47 | 28 | 16 | s58 |
| Muscle detail | s35 | 64 | 37 | 16 | s59 |
| Tier ladder | s37 | 78 | 20 | 14 | s60 |
| Kinetic Rank | s33 | ≈150 | 24 | 18 | s61 |
| Exercise detail | s36 / s26 | 70 / 178 | 42 | 30 | s62 |
| Live workout | s16 | 60 | 23 | 12 | s63 |
| Workout complete | s38 / s17 | 54 / 76 | 26 | 20 | s64 |
| Plan chat | s39 | 90 | 36 | 36 | s65 |
| Rebuild | s21 | 188 | 42 | 24 | s66 |
| Check-in | s20b | 51 | 25 | 14 | s67 |
| Check-in result | s20 | 164 | 28 | 16 | s68 |
| Alerts | s30 | ≈170 | 51 | 48 | s69 |
| You | s41 / s24 | 234 / 177 | 37 | 40 | s70 |
| Personal details | s41 rows | ≈60 | 29 | 12 | s71 |
| Paywall | s13c | 146 | 61 | 40 (legal excluded) | s72 |

v3 tokens include numbers and the status bar, so they sit above the word budget (which excludes them). Review verdicts are in each export folder's `README.md` and in `stitch_mirra_ai_personal_trainer/V3_INDEX.md`.

## 3. Copy rules

1. Titles are 1–2 words (`Fuel`, `Goal`, `Rebuild`). No eyebrow above, no subtitle under.
2. No engine names, version tags or jargon: drop `Mirra Vision`, `v2.4 AUTO-SYNC`, `Calibration engine`, `Microcycle`, `Net metric retention`, `Multi-spectrum ingest`, `Zero guilt shift`.
3. Explanations become an `(i)` button with a one-sentence sheet, or go (tier rules, RPE meaning, goal estimate note, credit refills).
4. Error, empty and limit copy: ≤8 words plus one action (`No meals yet.` + `Snap one`).
5. AI copy (coach lines, meal notes, alert bodies) passes `sanitizeAiCopy`. Prompt contracts cap it: bubble ≤12 words, alert body ≤10, meal note ≤8.

## 4. Per-screen changes

Format: **Now** (problems) → **v3** → **Keep** (behaviour, handlers and data unchanged unless stated).

### 4.1 Today — keep
Reference. Two shared fixes in AMI-202: the focus sub shows the raw split id `full` (map to a name or hide); `WHY? AI RATIONALE` becomes an `(i)` icon.

### 4.2 Fuel tab (s50) — AMI-203
- **Now:** big number + donut repeat each other; `175g left` under every macro; 3 equal CTAs; 4 text links in the plan header; meals far below the fold.
- **v3:** lime hero `LEFT TODAY` · kcal left (count-up) · ring % · `Snap meal` / `Log`. Three macro tiles. `Today's plan` + `n/m` chip + 3 icon buttons (prefs, add, ask coach). Meal plan as a photo rail (check = logged, `Log` pill = open). Water action row with 11 pips + `+250`. `Logged` list.
- **Keep:** History (icon), Describe (Log meal tile + hero long-press), Generate plan (empty rail = one lime card `Plan my meals`), Rebalance (chip in plan header), Swap/Chef/Delete (long-press menu + `MealDetailSheet`), `+500` (long-press `+250`), tip pill, edit/delete logged meals, `?section=plan`.

### 4.3 Log meal (s51) — AMI-203
- **Now:** `Snap · or enter manually below`, `Snap or describe — Mirra fills in the numbers`, derived macro block, `Quick Micro-Adds`.
- **v3:** slot icon chips; three big tiles `Snap` (lime) / `Photo` / `Describe`; `OR TYPE IT`; name field; kcal + protein big steppers (tap number to type); quick adds as photo chips (`Whey +25g`); `Save meal`.
- **Keep:** all snap modes, rebalance prompt after save, derived macros (shown on the save toast).

### 4.4 Meal scan + result (s52, s53) — AMI-204
- **Now:** reticle %, `ANALYZING MACROS`, 4 rotating sentences, `Multi-spectrum ingest` card; result has `Mirra Vision`, `N% confidence`, `Vision ingest · name`, three long note cards, `Tap any row to adjust grams`.
- **v3 scan:** full-bleed photo, corner brackets, one moving scan line, one chip with 2-word statuses (`Reading plate…`, `Finding food…`, `Sizing portions…`, `Adding up…`) + 4 step pips.
- **v3 result:** photo hero with name + 3-dot confidence chip (`Sure` / `Unsure` / `Guess`); giant kcal + `% of day` ring; 3 macro tiles; one warning chip (`High sodium` → sheet); `On the plate` rows with gram chips; `+ ADD`; footer `Fix` / `Save meal`.
- **Keep:** retake/rewrite, portion, add-ingredient and fix sheets, micronutrients (in the warning sheet), low-confidence + offline cases (→ `Guess` chip + one line in `FixSheet`). FailView: titles ≤5 words, bodies ≤8, buttons unchanged.

### 4.5 Nutrition history (s54) — AMI-205
- **Now:** `HISTORY / Nutrition & Energy`, 3-item legend, `Target baseline:` line, footer sentences, text KPIs.
- **v3:** `History`, D/W/M segment, range arrows; chart card led by `AVG / DAY` + big number + delta chip; bars coloured under/over, no legend; target line labelled with its number; KPI tiles (`5/7` + day dots, workouts, protein avg); macro bars; meal photo rail.
- **Keep:** jump to today, cache notice (`Offline` chip), workout-minute line (`Workouts` toggle chip on the chart), meal sheet, empty states.

### 4.6 Progress + Compare (s55, s56) — AMI-206
- **Now:** `Microcycle` / `Progress Gallery` / `4 check-ins · synced when online`; photos at half size; 3 stat cards; long empty copy.
- **v3 Progress:** `Progress` + camera-plus; photo-pair hero with lime split handle, date chips, `Compare`; Weight tile (number, delta chip, sparkline, `+ Log`) + Goal tile (date, status chip, wedge); check-in thumbnail rail; `Calories & training` action row. `Photos saved` / `Streak` move to the rail count and the You rank tile.
- **v3 Compare:** full-bleed draggable split, fact chips (`35 days`, `−2.6 kg`, `12 sessions`), `Share`.
- **Keep:** add photo + fallback, load more, LogWeightSheet, history link, share, private lock.

### 4.7 Goal (s57) — AMI-206
- **Now:** five long notices, legend text, vertical milestone list with sentences, 3-bar "stay on track" + action sentence.
- **v3:** lime hero (`75 KG GOAL`, date, range, status chip, % ring); chart without legend text (`(i)` explains); Start / Now / To go tiles; milestone badge rail; `This week` three rings (sessions, check-ins, fuel); `Log weight`; `Estimate. Not medical advice.`
- **Keep:** restart (⋯), edit goal, all statuses, skeleton/error/empty; calibrating note → `(i)` sheet.

### 4.8 Strength map, muscle detail, tier ladder (s58–s60) — AMI-207
- **Now:** good visuals but list-shaped; overall card carries a sentence; ladder opens with a 25-word paragraph + a division sentence.
- **v3 map:** overall badge inside a progress ring + `62% → Silver I`; larger body; 2×3 badge grid replaces the list.
- **v3 sheet:** badge, `TO GOLD II` bar, lime `NEXT` card `100 kg × 8`, lifts with photo thumbs, `Rest never lowers a tier.`
- **v3 ladder:** one line, division legend drawn with badges (`III → II → I`), vertical badge track with a `You` row.
- **Keep:** add-weight unlock state, front/back, tap muscle, retry, skeleton. Do not touch `features/anatomy/**` (AMI-201 owns contrast).

### 4.9 Kinetic Rank (s61) — AMI-207
- **Now:** `Performance ladder` + intro sentence, hero with 5 text lines, 5 long tier rows with blurbs, footer sentence.
- **v3:** streak ring (flame, `12`, `DAY STREAK`); `Ember` + chip `12/30 to Forge`; horizontal path of 5 nodes with day counts; one perk row for the next tier (tap → blurb); `Train today`.
- **Keep:** share, refresh, all tier states, blurbs (perk sheet). **D1** applies (§8).

### 4.10 Exercise detail (s62) — AMI-208 (after AMI-200 merges)
- **Now:** `Library movement` eyebrow; `Target musculature` % bars repeat the anatomy; long protocol; `COACH FORM CUE` block.
- **v3:** name + chips on the photo; 4 big prescription numbers; anatomy with % legend (replaces `MuscleBars`); tier row with bar; `How to` rail of three ≤6-word steps (coach cue → step 3 sub or `(i)`); `Swap` / `Start lift`.
- **Keep:** in-session vs library docks, SwapAddSheet, not-found state.

### 4.11 Live workout (s63) — AMI-209
- **Now:** `MIRRA LIVE`, `EXERCISE 1 OF 4`, 3-column stat strip, `TARGET LOAD TRACK` card, text links; numbers compete.
- **v3:** exercise n/N segment pips; time + kcal chips; exercise card (photo, name, rep range); **rest ring** centrepiece; set circles (done = check); two big steppers; `Log set n` 64 pt; icon actions Swap / Skip / Finish.
- **Keep:** pause, edit a done set (tap its circle), hold-repeat steppers, typed entry, resume-to-log, close.

### 4.12 Workout complete (s64) — AMI-209
- **Now:** `SESSION LOGGED` + sentence; `Set Intensity Curve` with **static fake bars**; RPE, recovery and next-lift sentences.
- **v3:** check pop + `{Day} done`; 3 numbers; tier-up badges (tier-sweep clip behind the first); 10-segment RPE bar + big number + label; chips `36h recovery`, `Pull · Fri`; `Done`.
- **Keep:** RPE save (AMI-172), tier-up data, haptic, routes. **D2** (§8).

### 4.13 Plan chat (s65) — AMI-210
- **Now:** 35-word welcome, `M` avatar, proposal card of struck sentences.
- **v3:** **Volt** avatar; welcome `What should I change?`; quick asks as icon chips; proposal = before → after mini number cards, removed items as `− Plank` chips, impact chip `Still Feb 18`; `Change` / `Apply`.
- **Keep:** all diff kinds (workout, meal, schedule, prefs use the same mini-card grammar with kcal or day labels), statuses, quota (chip `3 left`), lock while pending, mic.

### 4.14 Rebuild (s66) — AMI-210
- **Now:** 188 tokens: version tags, `Net metric retention`, coach + adapt cards of sentences, `Accept New Plan (Apply Rebuild)`.
- **v3:** lime hero `WEEK REBUILT` / `2 days moved` with before/after week dot strips; Volume / kcal / Recovery tiles; New/Before segment with photo rows (`Moved` chip); `Apply`, `Edit days`. Loading: `volt-think` clip + `Rebuilding…`.
- **Keep:** Pro gate, error/retry, empty, routes. Coach message → Volt bubble at the loading → result hand-off (≤10 words).

### 4.15 Check-in + result (s67, s68) — AMI-211
- **Now:** hero photo, `3 taps. We adjust the plan.`, text tiles; result shows `Calibration engine · realtime`, `Mirra proposal · tap to override`, `Volume match` / `Fatigue index`.
- **v3 check-in:** Volt in the quiz spot asks `How are you today?` (pattern learned in onboarding); energy = 5 battery tiles; sleep = 3 moon tiles; soreness chips + area chips; `Note` / `Photo`; `Update my day`; `Skip — rest counts`.
- **v3 result:** Volt happy + `Lighter today.`; status chips; session before → after mini cards; `Lighter` / `Keep plan` / `20 min`; Volume % + Fatigue % tiles; `Looks good`, `Keep original`, `Week preview →`.
- **Keep:** everything, incl. auto-apply states (chip under the Volt row).

### 4.16 Alerts (s69) — AMI-212
- **Now:** long titles, 25-word bodies, soft ask with a sentence, footer sentence.
- **v3:** coloured icon tile per type (streak crimson, tier lime, food lavender, plan grey); title ≤5 words, body ≤10, one pill; `Today` / `Earlier` groups; one-line soft ask; mark-all as an icon.
- **Keep:** filters, reminder switches (move to You › Alerts), load older, routes on tap. Footer sentence → soft-ask `(i)`. AMI-212 caps server bodies.

### 4.17 You + personal details (s70, s71) — AMI-213
- **Now:** 177–234 tokens; rows like `Filters kit for coach and plan rebuilds`, `One short spoken tip a day when you open Today`, `Coming soon — redistributes…`; 3-group footer.
- **v3 You:** profile card with body chips; goal action row; Rank + Strength tiles; credits ring tile; trainer face row; plan action row; one icon settings card (location chip, alerts, daily cue, subscription, health `Soon`, privacy & terms, sign out; delete account at the bottom of the privacy sheet).
- **v3 details:** 2-column value tiles (sex, age, height, weight, goal, pace pips), units toggle, `About your days`.
- **Keep:** every editor sheet, rebuild prompt (lime action row when dirty), diet prefs, trainer select + voice preview, credits refresh, linked accounts (subscription sheet), delete double-confirm. **D3** (§8).

### 4.18 Paywall (s72) — AMI-214
- **Now:** 146 tokens: five benefit rows with 6–9-word subs, hero sentence.
- **v3:** photo hero `Your week, adaptive.`; five icon tiles with number chips (`6 voices`, `180+ moves`, `1 tap`, `24/7`, `Zero guilt`); annual / monthly cards; CTA. Legal line verbatim (required). `1 tap` replaces `Sub-second` (honest claim).
- **Keep:** restore, close rules, trial gating, RevenueCat port, `content/onboarding-checkout.ts` + `store-copy.ts`.

## 5. Motion guidelines

Motion answers "what just changed?" or "something is working". It never decorates.

| Tool | Use for | Rules |
|---|---|---|
| **HyperFrames clip** (`MotionClip`, MP4 + WebP poster) | Rare rich moments a live view can't draw cheaply: `tier-sweep` behind the first tier-up badge (s64); `volt-think` on Rebuild loading (s66, existing clip, 300 pt slot). Optional: `volt-celebrate` once when a new Rank tier unlocks (s61 node). | ≤1 per screen. Never in rows or rails. Play once; loop only while waiting, unmount when the wait ends. Reuse existing clips; a new clip needs a motion ticket and ≤300 KB. Reduced motion → poster. |
| **Reanimated micro-motion** (UI thread, `ui/motion/micro.ts`) | Hero number count-up on first mount of the day (≤600 ms). Ring/bar fill from 0 (500 ms ease-out). Digit roll on change (`+250`, set logged; 250 ms). Press scale 0.97 + light haptic. Selection spring on chips/tiles/RPE. Check pop (0.6 → 1.08 → 1, success haptic) on Save meal, Log set, Apply. Rest ring countdown (linear). Compare slider drag. Live Volt states. List entrance via `entrance()` (≤6 items, 40 ms stagger). | ≤400 ms except count-up and timers. Never blocks input. One moving thing per card. Replays only when data changes, not on every focus. |
| **None** | Text, titles, settings rows, legal, errors (fade only), sheets beyond default, scrolling, tab switches, anything while the keyboard is open. | No ambient loops on data screens, no parallax, no confetti, no glow pulses. |

Reduced motion (`use-reduced-motion`): final values instantly, no count-up, clip posters, live Volt at rest. Haptics stay.

Per screen: Fuel (count-up, ring/bar fill, water digit roll, check pop on rail log), Log meal (stepper digit roll, check pop on save), Meal scan (scan line sweep, the only loop, stops on result), Meal result (count-up, ring fill), History (bar grow on range change, 300 ms), Progress/Compare (slider drag), Goal (ring fill, chart draw once per visit, 600 ms), Strength (ring fill; badge pop when a tier changed since last visit), Rank (ring fill, node pulse once on unlock + optional `volt-celebrate`), Exercise detail (none beyond press), Live (rest ring, set-circle check pop, digit roll), Complete (check pop, `tier-sweep`, RPE spring), Plan chat (Volt think/cheer, card slide-in), Rebuild (`volt-think` while waiting, strip dots morph once), Check-in (tile spring, Volt cheer), Alerts / You / Details / Paywall (press only).

## 6. Volt after onboarding (sparingly)

Volt means "the coach is talking to you". It appears only where the coach speaks or thinks:

| Where | Size | States | Why |
|---|---|---|---|
| Check-in (s67) quiz spot | md 60 pt | idle → cheer on submit | Same Q&A pattern as onboarding |
| Check-in result (s68) | md | happy (celebrate tail) | Says the change in 2 words |
| Plan chat (s65) avatar | sm 32 pt | idle; think while `Preparing…`; cheer once on Apply | Replaces the `M` avatar |
| Rebuild loading (s66) | `volt-think` clip | loop while waiting | Long AI wait |
| Empty states: Fuel no meals, Progress no photos, Alerts empty | sm | idle | Friendly, ≤6 words + one action |

Not on: Today, Live workout, Workout complete (tier-sweep owns that moment), Paywall, Strength, Rank, History, settings.
Limits: ≤1 Volt per screen; bubble ≤12 words (`VOLT_BUBBLE_MAX_WORDS`); use `features/volt` (`Volt`, `VoltBubble`) only, no new geometry; never AI free text over the cap.

## 7. Priority and waves

Order by daily use × current confusion: 1 Fuel + Log meal · 2 Meal scan/result · 3 Live + Complete · 4 Check-in · 5 Progress + Goal + Compare · 6 Plan chat + Rebuild · 7 You + details · 8 Strength + Rank · 9 Exercise detail (after AMI-200) · 10 Alerts · 11 History · 12 Paywall (ship with the next pricing test).

| Wave | Tickets |
|---|---|
| 0 | PM + user approve Stitch s50–s72 on `design/visual-first-r4`; PM decides D1–D3 |
| 1 | AMI-202 visual primitives, budgets, Today fixes |
| 2 | AMI-203, 204, 205, 206, 207, 209, 210, 211, 212, 213, 214 (parallel, disjoint files) |
| 2b | AMI-208 Exercise detail, after AMI-200 merges |
| 3 | AMI-215 headless iOS visual sweep, word audit, Stitch parity |

## 8. Open decisions

- **D1** The Rank tier named `Volt` clashes with the coach character. Proposal: display it as **Surge** (`content/rank.ts` labels only; id `volt` unchanged; no data migration). s61 shows `Surge`. If PM declines, the build keeps `Volt`.
- **D2** The fake `Set Intensity Curve` (static bars) is removed from Complete. A real curve from per-set RPE can come later.
- **D3** The disabled `Adaptive rebuild — Coming soon` row is removed from You (not shipped).
