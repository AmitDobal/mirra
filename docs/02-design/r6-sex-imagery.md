# Round 6: sex-aware imagery, bigger onboarding Volt, more cutouts (AMI-233, AMI-239)

Owner brief, 2026-12-03:

1. A user who picks Male sees men, Female sees women, "Prefer not to say" (or nothing picked
   yet) sees men. Everywhere a person stands for the user. Trainers are characters: unchanged.
2. Onboarding screens with empty space get a bigger Volt at the top, as the trainer.
3. Bare screens inside the app get a cutout, on a brand-colour surface.

Scope: `apps/mobile` only. No API change, no new AI call, no new limit or flag (so nothing to
add to the admin console). Cost: zero at run time; six new WebP files, 126 KB in the bundle.
Builds on `r5-revamp.md` (§5 imagery, §6 Volt, §7.3 motion table).

## 1. The rule

One resolver, `apps/mobile/src/ui/kit/person-art.ts`:

- `artSex(value)`: `"female"` → `female`. Every other value (`male`, `prefer_not`,
  `unspecified`, null, junk) → `male`.
- `personArt(slot, sex)` → `{ source, label }`. Scene slots: `squat`, `curl`, `run`, `rest`,
  `press`. Exercise demo slots (AMI-239, §8): `bench`, `dbpress`, `incline`, `machine`, `pushup`,
  `fly`, `pushdown`, `row`, `pullup`, `deadlift`, `plank`.
  Files: `assets/cutouts/<slot>-<female|male>.webp`.
- `resolvePersonSex({ draft, remote, local })` picks where the sex comes from:
  1. Quiz open (`draft.completed` false) and the sex step answered → the draft answer.
  2. Else the server profile (`GET /v1/me` → `profile.sex`), when loaded. This is why a change
     in You → Details shows at once, including a change to "Prefer not to say".
  3. Else the SQLite profile (offline, before `/me` lands).
  4. Else the finished draft. Else male.

Screens do not call the resolver. They render `<PersonCutout name size />` or
`<PersonThumb lift />` (`features/person/`), which read the sex with `usePersonSex()`.
The kit `Cutout` refuses a person without a `sex` (type error). A unit test fails if any file
other than `person-art.ts` requires an athlete cutout.

## 2. Slot inventory

Every image in the app. "Sexed" = follows the rule above.

| # | Screen | File | Asset before | Person? | Now |
|---|---|---|---|---|---|
| 1 | Today hero, training day | `today/TodayHeroCard` | `squat` (woman only) | yes | `squat` pair |
| 2 | Today hero, rest day | `today/TodayHeroCard` | `rest` (man only) | yes | `rest` pair |
| 3 | Goal hero | `goal/GoalHero` | `run` (woman only) | yes | `run` pair |
| 4 | Progress hero | `progress/WeightHero` | `run` (woman only) | yes | `run` pair |
| 5 | Paywall hero (onboarding and in-app) | `onboarding/components/PaywallHero` | `curl` (man only) | yes | `curl` pair |
| 6 | Week reveal hero | `onboarding/components/WeekRevealPlan` | `run` (woman only) | yes | `run` pair |
| 7 | Strength map hero | `strength/OverallCard` | `curl` (man only) | yes | `curl` pair |
| 8 | Exercise hub, today's session card | `exercise/HubSections` | `squat` (woman only) | yes | `squat` pair |
| 9 | Check-in result, lighter day | `checkin/ResultParts` | `rest` (man only) | yes | `rest` pair |
| 10 | Check-in result, plan kept or 20 min | `checkin/ResultParts` | none | yes | new: `press` pair |
| 11 | Rebuild hero | `coach/RebuildScreen` | `rest` (man only) | yes | `rest` pair |
| 12 | You, plan row thumbnail | `you/YouPlanSection` | Stitch gym photo (man) | yes | `PersonThumb` (pose by workout name) |
| 13 | Muscle detail, lift rows | `strength/MuscleDetailBody` | Stitch gym photos (mixed) | yes | `PersonThumb` (pose by lift name) |
| 14 | Onboarding physique tiles (5) | `onboarding/v3/you/PhysiqueTiles` | male + female sets; prefer-not alternated F/M | yes | same sets; prefer-not → male set |
| 15 | Anatomy figures: exercise hub rows, swap/add sheet rows, exercise detail, strength map, focus picker | `anatomy/*`, `exercise/body-map/*` | male + female paths | yes | sexed by the same hook as the cutouts (AMI-239: `useProfileSex` returns `usePersonSex()`), so prefer-not → male and a Details change shows at once |
| 16 | Exercise detail hero | `exercise/DetailHero`, pose from `exercise/hero-art.ts` | 13 Stitch gym photos, one per lift, mixed sexes | yes | AMI-239: `PersonCutout` on a lime card, pose by movement (§8). Photos deleted |
| 17 | Trainer faces (6) | `trainer/PersonaAvatar` | cutout portraits | character | unchanged by rule |
| 18 | Volt, every pose | `ui/volt/*` | 7 poses | character | unchanged |
| 19 | Fuel hero, Log meal tile | `fuel/*` | `bowl` | no | unchanged |
| 20 | Meal rows | `fuel/parts/meal-photo` | oats photo | no | unchanged |
| 21 | User photos: progress, compare, mirror, meal snaps, avatar | several | the user's own files | the user | unchanged |
| 22 | Tier-up sweep clip | `workout/TierUpList` | `tier-sweep.mp4` | no | unchanged |

Removed: `features/onboarding/imagery.ts` and `features/today/exercise-photo.ts`. The first
was the old Stitch photo picker (no screen used it); the second fed slots 12 and 13.
`imageryModeForSex` / `cardGender` ("mixed" alternation) are gone with them.

Checked for AMI-239, no person drawn: live workout (Volt and numbers), workout complete (Volt
and stats). The swap/add sheet and the hub rows draw the anatomy figure (row 15).

Slots 1 to 16 are the sexed slots. Onboarding screens not listed (welcome, quiz steps,
give-backs, generating, timeline, auth) show Volt only.

## 3. New images

Generated with the `chatgpt-image` skill, transparent PNG, sources kept in
`~/Downloads/chatgpt-images/` (not in git). Then `scripts/cutout/cutout.mjs --size 512 --trim --pad 2 --quality 80`
(alpha speckle cleared, 2 px edge erode, lanczos3, WebP) and checked on lime, near-black and
lilac. Same pose, framing and light as the other half of each pair.

| File | Pair of | Notes |
|---|---|---|
| `cutouts/squat-male.webp` (24.8 KB) | `squat-female.webp` (was `squat.webp`) | kettlebell goblet squat, three-quarter right |
| `cutouts/curl-female.webp` (17.9 KB) | `curl-male.webp` (was `curl.webp`) | one dumbbell up, one down |
| `cutouts/run-male.webp` (19.7 KB) | `run-female.webp` (was `run.webp`) | running toward the camera |
| `cutouts/rest-female.webp` (23.5 KB) | `rest-male.webp` (was `rest.webp`) | sitting on a box, towel on the shoulder |
| `cutouts/press-male.webp` (21.0 KB) | new pair | dumbbells overhead |
| `cutouts/press-female.webp` (18.9 KB) | new pair | dumbbells overhead |

New files: 512 px, each ≤ 25 KB. The four older halves stay at 640 px (24 to 44 KB). Test budget:
≤ 50 KB, alpha required. Largest drawn size is 152 pt, so 512 px covers 3x.

## 4. Onboarding Volt

Before: Volt was 56 pt beside the question on every quiz step. Steps with two or three
answers left half the screen empty.

Now: on a step with room to spare Volt stands **above** the question, centred, at 160, 128, 104 or
88 pt, and the question is centred under him. On a full step nothing changes.

The size comes from `features/onboarding/v3/quiz-volt-layout.ts` (`quizVoltSize`): for the
step, the window height, the safe-area insets and the buttons on screen, it takes the largest
size at which Volt + question (two lines) + all answers + 16 pt of air end above the sticky
button. If none fits, Volt stays inline at 56 pt. So he never pushes an answer under the
button and never makes a step scroll that did not scroll before.

| Step | iPhone 16 Pro (874 pt) | iPhone SE (667 pt) |
|---|---|---|
| sex, experience, pace, schedule, cycle | 160 | 160 |
| goal | 160 | inline |
| session | 160 | 104 |
| age, height, weight, target | 128 to 160 | inline (the wheel and rulers do not scroll) |
| equipment, diet | 128 | inline |
| physique, focus, baseline, trainer, mirror (already full) | inline | inline |
| lifestyle, avoid, cuisine (text field: the keyboard needs the room) | inline | inline |

Checked by eye on both phones (e2e screenshots `qNN-*` of `onboarding-fresh` and
`onboarding-v3-plan`): every answer and the button are on screen on every step.

Motion (same Volt, same rules as r5 §6, nothing new loops): Volt enters first, then the
question 50 ms later, then the answers. He breathes in `think` while the user chooses, swaps
to `cheer` with a hop for 600 ms when an answer lands or a section starts, and stands still
under reduced motion. One Volt per screen, on canvas, never on lime.

## 5. More cutouts

| Where | What | Surface |
|---|---|---|
| Check-in result, plan kept or 20 min | `press` athlete (the card had a picture only on a lighter day); cross-fades 160 ms with `rest` when the pick changes | lime plan card |
| You, plan row | athlete thumbnail by workout type, replaces a dark gym photo | lime tile, 48 pt |
| Muscle detail, lift rows | athlete thumbnail by lift type, replaces dark gym photos | lime tile, 48 pt |

A thumbnail is the same cutout drawn 1.7x inside a clipped lime tile, so the tile shows the
athlete from head to hips. Empty states keep Volt (r5 §4.7): an athlete there would break
"Volt is on every empty state".

## 6. Break-proof

Existing flows touched: onboarding quiz shell (every step), physique step, week reveal,
paywall (onboarding and in-app), Today hero, Goal, Progress, Strength map and muscle detail,
Exercise hub, check-in result, Rebuild, You.

| Case | What happens | Covered by |
|---|---|---|
| Sex male / female | Man / woman in every slot | `ui/kit/person-art.test.ts`; e2e `smoke-visual` with a male seed (16 Pro and SE) and with `--seed-sex female` (`npm run e2e:visual:female`), screenshots read by eye |
| Prefer not / unspecified | Man | `person-art.test.ts` (`artSex`, `resolvePersonSex`); `you-models.test.ts` (physique set) |
| Unknown or junk value from storage or server | Man, never a crash | `person-art.test.ts` |
| Onboarding, before the sex step | Man (welcome and the first two steps show no person, so nothing flips later) | `person-art.test.ts` (draft null) |
| Onboarding, after the sex step | Draft answer decides physique tiles, week reveal, paywall | `person-art.test.ts`; e2e `onboarding-fresh` (female) and `onboarding-v3-plan` (male): `week-reveal` screenshots |
| Onboarding, user goes back and changes sex | Store value changes, every mounted picture re-renders from the hook | Zustand selector; no test (one selector) |
| Redo the quiz on a device with an old profile | Open draft beats the stored profile | `person-art.test.ts` |
| Changed later in You → Details | `useProfileEdit` writes the server profile into the me-store; the profile beats the old draft and the old SQLite row, also for a change to "Prefer not" | `person-art.test.ts` |
| Signed in on a new phone (no draft, no SQLite row) | Server profile decides; man until `/me` lands | `person-art.test.ts` |
| Offline | SQLite profile, then the finished draft | `person-art.test.ts` |
| Free vs Pro | No gate on any picture; paywall hero uses the same rule for both | Not applicable (no entitlement read) |
| Missing, opaque or heavy file | Bundle fails on `require`; the test checks both files per slot, alpha and ≤ 50 KB | `person-art.test.ts` |
| A new screen draws an athlete without the rule | Type error (kit `Cutout` needs `sex`) and a guard test on `require` paths | `tsc`, `person-art.test.ts` |
| Lift name with no known movement, empty name, odd index | Thumbnail cycles press / curl / squat | `person-art.test.ts` (`personSlotForLift`) |
| VoiceOver | Cutouts stay decorative except the paywall hero (label has no sex in it); thumbnails are hidden, the row title names the lift | Unchanged props; label text in `person-art.ts` |
| Volt size: every step × SE / 16 Pro / Pro Max × with and without buttons | Largest size that fits above the button, else inline | `v3/quiz-volt-layout.test.ts` |
| Volt size: unknown step, zero or NaN height or insets | Inline 56 pt | `quiz-volt-layout.test.ts` |
| Long question (two lines), info text open | Two lines are in the budget; info text opens on scroll steps only (cycle) and the body scrolls | `quiz-volt-layout.test.ts` (budget); SE screenshot of `cycle` |
| Large text setting | Scroll steps scroll; the wheel and ruler steps keep the same risk as before (Volt adds none on SE: inline there) | `quiz-volt-layout.test.ts` (SE rows) |
| Reduced motion | Volt static, entrances off, same layout | Kit `Volt` and `Enter` rules (r5); `e2e --reduced-motion` unchanged |
| iPhone SE | Top Volt only where it fits; every answer above the button | `quiz-volt-layout.test.ts`; `e2e:visual:se` plus the SE onboarding run |

## 7. Open

Nothing open. Both AMI-233 leftovers were closed in AMI-239 (§8): the exercise detail hero
(13 single-version Stitch photos) and the anatomy figures that stayed female after a change
to "Prefer not" until relaunch.

## 8. Exercise imagery (AMI-239)

Owner rule: the sex rule covers **all exercise imagery**. No API change, no new limit or flag
(nothing for the admin console). Cost: zero at run time; 22 new WebP files, 432 KB in
the bundle; 13 Stitch JPEGs (642 KB) removed.

### 8.1 Hero

Before: a gym photo in a dark frame; a woman on some lifts and a man on others, whatever the
user picked. Now: the lift name and tags on canvas, then a lime card (radius 24, 16:10 of the
content width, capped at 480 pt wide) with the athlete cutout centred, drawn at card height
minus 16 pt (205 pt on a 393 pt phone, 159 pt on SE). The cutout rises 12 pt and fades in
once (420 ms, 160 ms after the card); still under reduced motion. VoiceOver reads
"<lift> demo" for the card; the label has no sex in it.

### 8.2 Pose per lift

`features/exercise/hero-art.ts` `heroSlot({ name, thumb, pattern })`, pure:

1. The lift name decides first (a table of patterns: "curl" → `curl`, "pull-up" or "pulldown"
   → `pullup`, "squat", "lunge" or "leg press" → `squat`, "plank" or "crunch" → `plank`, …).
2. Else the catalog pose hint (`thumb`, the old photo key).
3. Else the movement pattern: push → `press`, pull → `row`, legs → `squat`, core → `plank`.
4. Else `press`.

So a custom lift from plan chat, a library lift with no hint and a row with junk fields all
get a picture. The 13 poses on the hero: the 11 new ones plus `press` and `squat`
(`curl` and `run` also appear, for curls and cardio).

### 8.3 New images

`chatgpt-image` skill, one transparent 3:2 sheet per pose with the man on the left and the
woman on the right (same pose, angle, scale and light in one generation), sources in
`~/Downloads/chatgpt-images/mirra-ex-<pose>.png` (not in git). Then
`scripts/cutout/slice-row.mjs` (split, keep the largest blob) and
`scripts/cutout/cutout.mjs --size 416 --trim --pad 2` (speckle cleared, 2 px edge erode,
lanczos3, WebP). 416 px = 2x the largest drawn size. Each checked on lime, near-black and lilac.

| Pose | Male | Female | Notes |
|---|---|---|---|
| `bench` | `cutouts/bench-male.webp` (26.8 KB) | `cutouts/bench-female.webp` (23.8 KB) | barbell bench press, three-quarter side |
| `dbpress` | `cutouts/dbpress-male.webp` (22.9 KB) | `cutouts/dbpress-female.webp` (22.3 KB) | flat dumbbell press on a bench |
| `incline` | `cutouts/incline-male.webp` (21.8 KB) | `cutouts/incline-female.webp` (19.8 KB) | incline dumbbell press, 40 degrees |
| `machine` | `cutouts/machine-male.webp` (25.5 KB) | `cutouts/machine-female.webp` (24.3 KB) | seated chest press machine |
| `pushup` | `cutouts/pushup-male.webp` (19.4 KB) | `cutouts/pushup-female.webp` (18.4 KB) | top of a push-up, side on |
| `fly` | `cutouts/fly-male.webp` (18.2 KB) | `cutouts/fly-female.webp` (16.9 KB) | cable fly, end position, front on |
| `pushdown` | `cutouts/pushdown-male.webp` (15.8 KB) | `cutouts/pushdown-female.webp` (15.2 KB) | rope pushdown, end position |
| `row` | `cutouts/row-male.webp` (21.8 KB) | `cutouts/row-female.webp` (20.4 KB) | barbell bent-over row, side on |
| `pullup` | `cutouts/pullup-male.webp` (17.7 KB) | `cutouts/pullup-female.webp` (16.4 KB) | top of a pull-up, front on |
| `deadlift` | `cutouts/deadlift-male.webp` (20.3 KB) | `cutouts/deadlift-female.webp` (18.8 KB) | Romanian deadlift, bar below the knees |
| `plank` | `cutouts/plank-male.webp` (12.8 KB) | `cutouts/plank-female.webp` (12.3 KB) | forearm plank, side on |

Test budget for these slots: ≤ 27 KB, alpha required, both sexes on disk, no unused file.

### 8.4 Anatomy figures

`useProfileSex` (exercise hub rows, swap/add sheet, exercise detail, strength map) kept its
own rule: a known local sex beat a server "unspecified". After a change to "Prefer not" in
You → Details the figures stayed female until relaunch. It now returns `usePersonSex()`:
one rule for figures and cutouts. `profile-sex.ts` (`pickProfileSex`) is deleted.

### 8.5 Break-proof

Flows touched: exercise detail (from Today, hub, search, swap sheet, plan chat lifts),
exercise hub rows, swap/add sheet, strength map, muscle detail.

| Case | What happens | Covered by |
|---|---|---|
| Sex male / female / prefer-not / unspecified / null / junk × every pose | Woman only for "female"; the man otherwise | `hero-art.test.ts` (pose × sex value), `person-art.test.ts` (file per slot × sex) |
| Each seeded catalog lift (20) | Pose of its movement | `hero-art.test.ts` (full table; fails when a lift is added without a pose) |
| Library lift (about 310) with a misleading hint (a curl hinted as a row) | Name wins | `hero-art.test.ts` |
| Lift with no mapped pattern: custom name, empty name, missing or junk hint or pattern, `toString` as a key | Hint → pattern → `press`; never throws | `hero-art.test.ts` |
| Sex changed in You → Details (also to Prefer not) | me-store profile changes; hero and anatomy figures re-render from the hook | `person-art.test.ts` (`resolvePersonSex`; the anatomy hook returns `usePersonSex()`) |
| Offline, new phone, quiz open | Same order as §1 | `person-art.test.ts` |
| Missing, opaque, heavy or orphan file | Bundle fails on `require`; test checks alpha, ≤ 27 KB, both sexes, no unused file | `person-art.test.ts` |
| A screen brings back a single-sex exercise photo | Guard test on the removed Stitch exports and `heroSource` | `person-art.test.ts` |
| Reduced motion | Cutout renders in place, no entrance | `DetailHero` (`useReducedMotion`); e2e `--reduced-motion`, `07-exerciseDetail` read by eye |
| iPhone SE | Card 175 pt high, figure 159 pt, title and tags above | e2e `e2e:visual:se` and female SE, `07-exerciseDetail` read by eye |
| Free vs Pro | No gate on the picture | Not applicable |
| Long lift name (two lines) | Title wraps above the card; card height depends on width only | Unchanged `Txt fit`; SE screenshot |
