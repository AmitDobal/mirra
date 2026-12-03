# Round 5 revamp: design system and motion spec (AMI-225)

Owner brief, 2026-12-03: the app must be idiot-simple, look like a serious trainer, and move on
every screen without being slow. Audit of today's build: `docs/02-design/r5-audit.md`.

**This spec replaces the Stitch exports** (`stitch_mirra_ai_personal_trainer/`) as the source of
truth for layout, components, copy and motion. The colour hexes stay the Kinetic palette, so the
app and the website (`mirra-web/docs/site-v2-direction.md`) stay one brand.

Code that implements it (all in `apps/mobile/src`):

| What | Where |
|---|---|
| Roles: colour, type, grid, layout, radii | `theme/r5.ts` |
| Kit: `Screen`, `ScreenHeader`, `Button`, `Card`, `StatTile`, `ListRow`, `Chip`, `Tag`, `Sheet`, `EmptyState`, `Cutout`, `Txt` | `ui/kit/` (import from `@/ui/kit`) |
| Motion tokens (pure) and primitives `Enter`, `ProgressFill` | `ui/motion/motion-tokens.ts`, `ui/motion/kit.tsx` |
| Press scale, count-up, digit roll, check pop, select spring (kept from r4) | `ui/motion/micro.ts`, `ui/visual/CountUpText.tsx` |
| Volt the trainer | `ui/volt/` (`<Volt pose=… />`), art in `assets/volt/` |
| Cutouts | `assets/cutouts/`, pipeline `scripts/cutout/cutout.mjs` |
| Proof screens | Today, Welcome, Paywall hero |

## 0. Direction

- **Product.** A personal trainer in your pocket for people who do not know what to do in a gym.
- **Character.** Strict, loud, on your side.
- **World.** A dark gym at 6 am: black rubber floor, one lime strip light, chalk, a coach with a whistle.
- **Moments.** One lime card per screen with a huge number or an athlete cutout. Volt reacting to what the user just did.
- **Signature.** Volt's whistle and lilac headband; he is on every empty state and every win, nowhere else.

Three things a first-time user must be able to say after one look at any screen: what this
screen is, what the number means, which button to press.

Where this spec overrides the `unslop` defaults, on the owner's instruction: display type is
700 weight, and short caps labels stay (they are the brand on the site and in the app).

## 1. Colour

Roles in `theme/r5.ts` (`tone.*`). Screens use roles, never palette steps or hex.

| Role | Hex | Use |
|---|---|---|
| `canvas` | `#131313` | Every screen background. Same as the website. |
| `card` | `#1c1b1b` | Default card, list row, sheet. Always with a hairline. |
| `cardRaised` | `#2a2a2a` | Control on a card, secondary button, bubble, unselected chip. |
| `field` | `#353534` | Input fill, progress track. |
| `hairline` | on-surface 8% | 0.5 pt border on dark cards. The only border. |
| `text` | `#ffffff` | Headlines and numbers. |
| `textBody` | `#e5e2e1` | Reading text. |
| `textMuted` | `#c5c9b0` | Labels, units, secondary lines. Never below 14 pt for required reading. |
| `accent` / `onAccent` | `#cbf150` / `#161e00` | Lime: the action and the hero. |
| `accent2` / `onAccent2` | `#d1beef` / `#21143a` | Lilac: data, second series, a data hero. |
| `danger` | `#ffb4ab` | Errors and "over target" only. |

Rules:

1. **One lime card per screen**, plus the sticky lime CTA. Selected chips are the only other lime.
2. Lilac never carries an action. It is for data (protein, sleep, second chart series).
3. Crimson streak flame and tier colours keep their r4 meaning (badges only).
4. No gradients, glows, coloured shadows, glass, or scrims over photos.
5. Contrast: white on canvas 18:1, muted on canvas 10:1, ink on lime 13:1, ink on lilac 10:1.
6. Depth on dark = surface step + hairline. A shadow only under the floating dock (`elevation.floating`).

The canvas stays `#131313` on purpose: it is the website's near-black, and the five shipped
motion clips are rendered on it. Going darker is an open question (§11).

## 2. Type

Fonts stay: **Space Grotesk 700** for display, numbers, labels and buttons; **Plus Jakarta
Sans 500** for reading text. Roles in `theme/r5.ts` (`text.*`), used through `<Txt role>`.

| Role | Size / line | Tracking | Use |
|---|---|---|---|
| `display` | 40 / 42 | -3% | One per flow screen: welcome, paywall promise, results. |
| `title` | 30 / 34 | -2% | Tab-root title, hero card title. |
| `heading` | 22 / 26 | -1% | Section title, sheet title, empty-state line. |
| `subhead` | 17 / 22 | 0 | Row title, pushed-screen title, Volt's line. |
| `body` | 16 / 24 | 0 | Reading text. |
| `bodySm` | 14 / 20 | 0 | Secondary line, unit. Smallest size for required reading. |
| `caption` | 12 / 16 | 0 | Legal lines and chart axes only. |
| `label` | 12 / 16 caps | +8% | 1–2 word labels on tiles and tags. |
| `button` / `buttonSm` | 16 / 20, 14 / 18 | 0 | 56 pt and 48 pt buttons. |
| `metricXl` / `metricLg` / `metric` | 56, 40, 28 | -3% / -2% | The number. One `metricXl` per screen at most. |

Rules: headlines ≤ 2 lines; a title that might not fit uses `fit` (shrinks to 70%, never
clips); numbers use the same format everywhere (`3,200`, `45 min`, `137 g`); Dynamic Type is
capped at 1.3× in `Txt`; no italics; no text below 12 pt.

## 3. Layout: rules that make overlap impossible

Constants in `theme/r5.ts` (`grid`, `layout`). 4 pt grid: 4, 8, 12, 16, 20, 24, 32, 40, 48.

| ID | Rule |
|---|---|
| L-1 | **Every screen is one `Screen`.** It is a column: header, body, footer. All three are in normal flow, so they cannot share pixels. No `position: absolute` for content; only for a badge on its own icon. |
| L-2 | **One scroll container per screen.** The body scrolls; the header and footer do not. No nested vertical scroll. Horizontal rails are allowed (L-7). |
| L-3 | **Header** = `ScreenHeader`: one 44 pt row under the status bar, same y on every screen. Tab root: `title` left + one trailing control. Pushed: back, centred `subhead`, one trailing control. Modal: close on the left. |
| L-4 | **Sticky CTA zone** = `Screen footer`: the one primary `Button` (56 pt), optionally one ghost button under it, optionally one caption line. It rides above the keyboard. Bottom padding = max(home indicator, 16). |
| L-5 | **Tab dock**: the dock is a row of the tab layout, under the screen, in normal flow (AMI-228). It is 12 + 64 + max(home indicator, 20) pt tall (`dockZone`), so no screen can draw under it. `DockFlowContext` tells `Screen` and `ScreenScroll` to drop the old 96 pt clearance; tab screens still pass `dock`. Pure math in `ui/kit/layout-model.ts` (tested). |
| L-6 | Side margin 20. Gap inside a group 12. Gap between sections 24. Card padding 16 (tile) or 20 (hero). |
| L-7 | A horizontal rail shows 40% of the next item at the right edge. Never a rail of chips for a choice of ≤ 4; wrap them instead. |
| L-8 | **Tap targets ≥ 44 × 44 pt.** A smaller glyph gets `hitSlopFor(size)`. Two targets are ≥ 8 pt apart. |
| L-9 | In a row, text has `minWidth: 0; flex: 1` and one line; the fixed thing (icon, value, button) never shrinks. Pictures sit in the row, not on top of it. |
| L-10 | Buttons never share a row with a picture. Actions get their own row under the content (see the Today hero). |
| L-11 | Radii: 24 tile and row, 32 hero and sheet top, 16 thumb, full pill for buttons, chips and tags. Inner radius = outer − padding. |
| L-12 | Small phones (height < 700 pt): heroes shrink their picture first, then the title role one step. Nothing scrolls under the footer; nothing is hidden. |
| L-13 | First screen of a tab ends on a whole card or shows ≥ 40% of the next one. |

## 4. Components

Each is one file in `ui/kit/`. Screens compose them and do not restyle them.

### 4.1 Button

| Variant | Look | Use |
|---|---|---|
| `primary` | lime fill, ink label | The one action of the screen. In the sticky zone. |
| `secondary` | `cardRaised` fill, white label | A second real choice (`Log by hand`). |
| `ghost` | no fill, muted label | Leave or skip (`I have an account`, `Not now`). |
| `ink` / `inkSoft` | dark fill + lime label / 12% ink fill + ink label | Primary / secondary **on a lime card**. |

Sizes: `lg` 56 pt (sticky zone), `md` 48 pt (in a card). Label 16 / 14 pt bold, sentence case,
≤ 3 words, a verb first (`Start workout`, `Log meal`). `loading` keeps the label and width,
shows a spinner, blocks taps. `disabled` = 40% opacity. Press = scale 0.97 + light haptic.
No outlined buttons, no caps mini-pills, no icon-only lime buttons.

### 4.2 Card

`tone`: `surface` (default) · `raised` · `lime` (the hero) · `lilac` (data hero). `size`: `tile`
(radius 24, pad 16) · `hero` (radius 32, pad 20). `onPress` makes the whole card one button.
Text on a colour card uses `cardInk(tone)`.

### 4.3 StatTile

Caps label → number (`metric`, counts up once) + unit on one baseline → optional bar
(`progress` 0–1). Two per row. A tile with no data shows a dash and a unit that says why
(`rest day`), or becomes an action row; never `N/A` or a lone `0`.

### 4.4 ListRow

64 pt minimum, 48 pt leading slot, `subhead` title + one `bodySm` line, trailing value or
chevron. All rows in a list are the same height.

### 4.5 Chip and Tag

`Chip` = a choice the user taps: 44 pt pill, lime when selected, springs once. `Tag` = a status
that is not tappable: 28 pt pill, caps label, tones `neutral` / `lime` / `lilac` / `ink`.
A tag is ≤ 2 words and must be a plain word (`Today`, `Done today`, `Rest day`, `New`).

### 4.6 Sheet

Bottom sheet for one small job. Hugs its content, max 85% of the screen, then its body
scrolls. Grabber, `heading` title, 44 pt close button, optional sticky action. Backdrop tap
closes. Never a full-height sheet with one sentence (use a screen or an `InfoButton`).

### 4.7 EmptyState

Volt (160 pt full screen, 72 pt in a card) + one line that says what is missing (≤ 5 words) +
one button that fixes it. Centred in the free space.

| Screen | Line | Button | Pose |
|---|---|---|---|
| Alerts | No alerts yet | Turn on alerts (if off) | idle |
| Fuel, logged list | No meals yet | Snap a meal | idle |
| Progress photos | No photos yet | Add a photo | idle |
| Compare | Add two photos | Add a photo | think |
| History | Nothing logged this week | Log a meal | think |
| Strength | Log a lift to get ranked | Start workout | push |
| Plan chat | Ask me to change anything | (input is the action) | think |
| Missed day (Today) | Missed yesterday. Today we fix it | Start workout | sad |

## 5. Imagery

Owner rule: **transparent cutouts on brand-colour cards, never photos with busy backgrounds.**

Pipeline: generate with the `chatgpt-image` skill (transparent PNG) → keep the source in
`~/Downloads/chatgpt-images/` (not in git) → `node scripts/cutout/cutout.mjs <in> <out.webp>
[--trim] --preview <png>` (clears alpha < 40, erodes the edge 2 px to remove the light fringe,
lanczos3 resize, WebP) → look at the preview on lime, near-black and lilac → ship under
`apps/mobile/assets/`.

Budgets: athlete cutout 640 px, ≤ 50 KB. Volt pose 512 px, ≤ 60 KB (test-enforced). Draw at
≤ half the pixel size. Today's shipped total: 12 files, 368 KB.

| Cutout | File | Sits on | Screens |
|---|---|---|---|
| Kettlebell squat | `cutouts/squat-<female\|male>.webp` | lime hero | Today (training day), Live workout start, Exercise hub hero |
| Dumbbell curl | `cutouts/curl-<female\|male>.webp` | lime hero | Paywall, Strength map hero |
| Runner | `cutouts/run-<female\|male>.webp` | lime or lilac hero | Progress hero, Goal hero, Week reveal |
| Athlete resting | `cutouts/rest-<female\|male>.webp` | lime or lilac hero | Today (rest day), Check-in result (lighter day), Rebuild |
| Dumbbell press | `cutouts/press-<female\|male>.webp` | lime hero or lime 48 pt tile | Check-in result (plan kept), lift thumbnails |
| Meal bowl | `cutouts/bowl.webp` | lime, lilac or dark | Fuel hero, Log meal, Meal plan |

**Sex-aware (AMI-233, `r6-sex-imagery.md`).** Every athlete ships as a female and a male
file with the same pose, framing and light. Screens draw them with `<PersonCutout name />`
(`features/person/`), which follows the user's sex through `personArt(slot, sex)` in
`ui/kit/person-art.ts`: Female → the woman; Male, "Prefer not to say" and unknown → the man.
Trainer faces and Volt are characters and do not change.

Rules: athletes wear black, so they sit on **lime or lilac only** (they vanish on dark). The
bowl works on any surface. The figure stands on the card's bottom edge or bleeds off the
right edge; the card clips it (`overflow: hidden`). One cutout per screen. User photos (meal
snaps, progress photos) stay real photos inside a plain dark frame with radius 16; no text on
top of them. Exercise demo media is a sexed athlete cutout on a lime card since AMI-239
(`r6-sex-imagery.md` §8; 416 px, ≤ 27 KB). The five cutouts are the website's set (same people,
same light). Trainer avatars need a cutout set of their own (open question).

## 6. Volt the trainer

Same name, same lime body. New: lilac sweat headband, silver whistle on a black cord, angled
brows, arms and feet. Clay-toy 3D render, transparent WebP.

| Pose | File | Means | Breathes | Hops on arrive |
|---|---|---|---|---|
| `idle` | `volt/volt-idle.webp` | Ready, fists on hips | yes | no |
| `cheer` | `volt/volt-cheer.webp` | Good job (set logged, streak kept) | no | yes |
| `push` | `volt/volt-push.webp` | Work now (set active, countdown) | no | no |
| `rest` | `volt/volt-rest.webp` | Recover (rest timer, rest day) | yes | no |
| `celebrate` | `volt/volt-celebrate.webp` | Big win (workout done, goal hit, purchase) | no | yes |
| `think` | `volt/volt-think.webp` | AI is working, a question | yes | no |
| `sad` | `volt/volt-sad.webp` | Missed day, error, offline | yes | no |

Events map to poses in one place (`poseForEvent`, `todayPose` in `ui/volt/volt-poses.ts`), so
every screen reacts the same way.

Motion (`ui/volt/Volt.tsx`, values in `VOLT_MOTION`), transform only, pivot on the feet:

- **Breathing** (calm poses): scaleY 1 → 1.03 and scaleX 1 → 0.985, 2,600 ms per cycle, ease-in-out. Stops when `paused` (screen not focused) and during a swap.
- **Pose swap**: squash to 1.12 × 0.86 in 110 ms → image changes at the lowest point → stretch to 0.94 × 1.08 in 130 ms → spring to 1 (`damping 11, stiffness 220`).
- **Hop** (`bump` changes, or a pose with "hops on arrive"): up 8 pt per 100 pt of height in 140 ms, spring down.
- **Reduced motion**: no breathing, no squash, no hop; the image swaps instantly.

Placement rules: Volt stands on canvas, a dark card or a lilac card. **Never on lime** (lime on
lime). One Volt per screen. Sizes 48–72 beside a line of text, 160–220 as the subject of the
screen. He is decorative for VoiceOver unless he is the only content (`spoken`).

The r4 SVG Volt (`features/volt/`) and the four `volt-*.mp4` clips were removed in AMI-230.
Every screen draws Volt with `<Volt pose />`; the only shipped clip is `tier-sweep`.

## 7. Motion

### 7.1 Tokens (`ui/motion/motion-tokens.ts`)

| Token | Value | Use |
|---|---|---|
| `DUR.tap` | 100 ms | Press in. |
| `DUR.quick` | 160 ms | Press out, chip select, small state change. |
| `DUR.enter` | 260 ms | Section entrance, pose swap half, sheet close. |
| `DUR.settle` | 420 ms | Sheet open, progress fill. |
| `DUR.long` | 600 ms | Count-up, the one long beat of a screen. |
| `EASE.out` | `cubic-bezier(0.23, 1, 0.32, 1)` | Entrances and feedback. |
| `EASE.inOut` | `cubic-bezier(0.77, 0, 0.175, 1)` | Things already on screen that move. |
| `EASE.drawer` | `cubic-bezier(0.32, 0.72, 0, 1)` | Sheets. |
| `SPRING.snappy` | damping 18, stiffness 260 | Selection. No visible overshoot. |
| `SPRING.bouncy` | damping 11, stiffness 220 | Volt, check pop, wins. |
| `ENTER` | rise 12 pt, stagger 50 ms, first 6 items | Section entrance. A full group settles in 510 ms. |

### 7.2 Rules

1. **Transform and opacity only.** Bars move with translateX inside a clipped track (`ProgressFill`), never by animating width.
2. **Motion follows a product event**: the screen arrived, the user pressed, a number changed, a set was logged. Nothing moves because time passed, except Volt breathing and a running timer.
3. **Frequency decides size.** Seen tens of times a day (tab switch, set stepper, chips): ≤ 160 ms and small, or nothing. Seen rarely (onboarding, wins, purchase): the long beat and the bounce live here.
4. **Entrance plays once per mount.** Tab screens stay mounted, so switching tabs does not replay it. Pull-to-refresh does not replay it. Lists longer than 6 items animate the first 6.
5. **One long beat per screen** (a count-up or Volt's swap), everything else ≤ 260 ms.
6. **Interruptible.** A new value retargets the running animation; nothing queues.
7. **Reduced motion** (`useReducedMotion`): end states at once. Kept: opacity fades ≤ 160 ms on sheets, haptics.
8. **Haptics**: `select` on a chip or option, `step` on a button, `success` on a logged set, a finished workout and a purchase.
9. Never: parallax, looping pulses, shimmer on text, floating cards, confetti that covers the screen, motion on scroll.

Shared recipes used in the table below:

- **E** = `Enter`: opacity 0 → 1 and translateY 12 → 0, 260 ms `EASE.out`, 50 ms stagger by section.
- **P** = press: scale 0.97 in 80 ms, out 140 ms, `step` haptic (`usePressScale`, built into `Button` and pressable `Card`).
- **C** = count-up: 0 → value, 600 ms `EASE.out`, once on mount, then from the old value on change (`CountUpText`).
- **F** = fill: translateX fill, 420 ms `EASE.out` (`ProgressFill`), after the section has entered.
- **S** = select spring: scale 0.94 → 1 on `SPRING.snappy` (`useSelectSpring`, built into `Chip`).
- **K** = check pop: scale 0.6 → 1.08 → 1 in 320 ms + `success` haptic (`useCheckPop`).
- **D** = digit roll: new text rises 8 pt and fades in, 250 ms (`useDigitRoll`).
- **Sheet** = slide from the bottom 420 ms `EASE.drawer`, backdrop fade; close 260 ms the same path.
- **Nav** = the stack's native push / modal transition. Not customised.

### 7.3 Per-screen motion table

| Screen | Entry | Feedback | State change |
|---|---|---|---|
| Splash | Volt `idle` scales 0.9 → 1 + fade, 420 ms `EASE.out`; wordmark fades 160 ms after | none | Cross-fade to Welcome, 260 ms |
| Welcome | E: Volt, then the line | P on both buttons | Volt hops once 430 ms after mount (says hi) |
| Quiz step (goal, sex, age, height, weight, target, pace, experience, baseline, equipment, schedule, session, focus, lifestyle, diet, avoid, cuisine, cycle, trainer, mirror) | E: question, then options (6 max) | S on the picked option + `select` haptic; P on `Next` | Progress bar F to the new step, 260 ms; Volt (`think`) swaps to `cheer` for 600 ms when an answer lands or a section starts. Roomy steps (AMI-233): Volt stands above the question at 88 to 160 pt (`quizVoltSize`), enters first, the question 50 ms after, the answers after that; full steps keep him at 56 pt beside the question |
| Reflect (give-back) | Number C 600 ms; line fades in 160 ms after | none (auto-advances) | Volt `cheer` hop on arrive; dots fill left to right 50 ms apart |
| Generating | Volt `think`, breathing | none | Status line D on each real job phase; bar F per phase; on ready Volt swaps to `celebrate` |
| Week reveal | E: day pills (7, 30 ms apart), hero, rows | P on `Looks good`; S on a day pill | Hero title D when the selected day changes |
| Timeline | Chart line draws once, 600 ms `EASE.out` (opacity + clip via translateX mask); labels fade after | Hold button: ink fill grows with translateX over the hold time, snaps back 200 ms on release; `success` haptic on commit | Volt `celebrate` on commit |
| Auth | E: plan card, buttons | P | Loading: button `loading`; error line fades in 160 ms |
| Paywall | E: hero, features, plans (stagger). Nothing loops | S on the plan card + radio K; P on the CTA | Price / CTA label D when the plan changes; purchase success: Volt `celebrate` on the next screen, not here |
| Today | E: coach line, hero, tiles, then the rest together | P on hero buttons, tiles, rows; S on a day | Minutes and kcal C; bars F; Volt swaps pose when the day's state changes (done → `celebrate`); notice pill fades in 160 ms |
| Exercise hub | E: search, chips, first 6 rows | S on a body-part chip; P on a row | Result list cross-fades 160 ms when the filter changes (no per-row stagger on filter) |
| Exercise detail | E: title block, stats (C), anatomy | P on the CTA | Demo athlete rises 12 pt and fades in 260 ms, once, 100 ms after its card; anatomy muscles fade to their colour 260 ms, once |
| Live workout | Nav only (user is mid-task) | P + `step` on ± steppers (number D 160 ms); `Log set` P + `success` | Set logged: pip K, Volt `cheer` hop, then `rest` while the ring counts down (ring is a real timer); set active: Volt `push`; last set: `celebrate` |
| Workout complete | Check K; title rises E; three stats C, 50 ms apart | S on the effort box; P on `Done` | Volt `celebrate` hops once on arrive; tier-up row slides in E after the stats |
| Fuel | E: hero, macros, plan, logged | P on buttons; water `+250 ml` P and the bar F | Hero number C from the old value when a meal is saved; ring F; new meal row enters with E at the top |
| Log meal | E: mode tiles, fields | S on meal type and mode; ± steppers D | Save: button `loading` → sheet / screen closes → Fuel hero counts |
| Meal scan | Volt `think` breathing over the photo frame | none | Result cross-fade 260 ms; error: Volt `sad` |
| Meal result | E: number (C), macros (F), items | P; item edit opens Sheet | Editing a portion: kcal D |
| Nutrition history | E: range control, chart, tiles | S on Day / Week / Month | Bars grow with scaleY from the baseline, 420 ms, once per range change; numbers D |
| Progress | E: hero, tiles, rows | P | Weight logged: number C from the old value, trend line redraws 420 ms |
| Compare | E: two photo frames | Slider thumb follows the finger (gesture, no easing) | Photo pick: frame cross-fade 260 ms |
| Goal | E: hero (date C as days left), chart, milestones | P; Sheet for the `…` menu | Chart line draws once 600 ms; milestone reached: K on its flag |
| Strength map | E: overall card, figure, tiles | S on Front / Back; P on a muscle tile | Figure cross-fades 160 ms on Front / Back; tier colour fades in 260 ms |
| Muscle detail | Sheet | P | none |
| Tier ladder | E: current-tier card, then rows (first 6) | P on a row | Current tier badge K once on arrive |
| Kinetic Rank | Streak number C; ring F 600 ms | P on the CTA | Level unlocked: lock swaps to badge with K + `success`; Volt `celebrate` |
| Check-in | E: question, groups | S on every option; P on the CTA | Volt (72 pt) `think` → `cheer` when all three answers are in |
| Check-in result | E: verdict, plan card, tiles (C, F) | S on Lighter / Keep / 20 min | Minutes D when the choice changes; the athlete cross-fades 160 ms between `rest` (lighter) and `press`; Volt pose follows the verdict (`rest` lighter, `idle` keep) |
| Rebuild | Loading: Volt `think`; then E: hero, tiles (C), days | S on New / Before; P on `Apply` | Day rows cross-fade 160 ms on New / Before; apply: K on the hero tag, Volt `cheer` |
| Plan chat | E: suggestion chips | P on send; chip tap fills the input | New bubble rises E; while the AI answers Volt `think`; answer arrives Volt `idle` |
| Alerts | E: banner, first 6 rows | S on a filter; P on a row; swipe to dismiss follows the finger, leaves by its own edge 260 ms | Mark all read: unread dots fade 160 ms |
| You | E: profile card, tiles (C), rows | P on rows; S on a trainer avatar | Credits ring F; trainer change: avatar ring moves with `SPRING.snappy` |
| Personal details | E: tiles | P on a tile; edit opens Sheet; S on kg / lb | Saved value D |
| Sheets and info popovers | Sheet | P | none |
| Errors / offline (any screen) | Line fades in 160 ms | P on `Try again` | Volt `sad` when the error is the whole screen |

Rejected on purpose (frequency or function): tab-bar icon bounce (tens of times a day);
per-row stagger when a filter or search changes (the user is reading); count-up on the live
workout steppers (the user is entering data); looping lime pulse on any CTA; shimmer
skeletons (use the last cached value, or Volt `think`); parallax on hero cutouts.

## 8. Screens: one job each

Every screen: one job, one primary action in the sticky zone (or in the lime hero on a tab
root), one lime card, at most one cutout or one large Volt.

| Screen | Job (the user's words) | Primary action | Lime card | Picture / Volt | Headline (≤ 8 words) |
|---|---|---|---|---|---|
| Welcome | Who is this? | Let's go | none | Volt 220 `idle` | Hi, I'm Volt. Your coach. |
| Quiz step | Answer one thing | Next (56 pt, sticky) | none | Volt `think`: 88 to 160 above the question when the step has room, else 56 beside it | The question, ≤ 6 words |
| Reflect | See what my answer gave me | (auto) | none | Volt 160 `cheer` | The number |
| Generating | Wait | none | none | Volt 160 `think` | Building your week |
| Week reveal | See my week | Looks good | Day hero | `run` cutout | Your week is ready |
| Timeline | See when I get there | Hold to start (lime) | none | chart | The date |
| Auth | Save my plan | Continue with Apple | none | Volt 72 `idle` | Save your plan |
| Paywall | Pay or leave | Start free trial / Subscribe | Hero | `curl` cutout | Proposed: `A coach that plans every day` |
| Today | What do I do now? | Start workout (in hero) | Hero | `squat` / `rest`; Volt 64 with his line | Workout name |
| Exercise hub | Find a lift | (tap a row) | Today's session card | `squat` | Exercises |
| Exercise detail | How do I do this lift? | Add to session | none | demo athlete cutout by movement, lime card (AMI-239) | Lift name |
| Live workout | Log this set | Log set N | none | Volt 72 `push` / `rest` | Lift name |
| Workout complete | I did it | Done | Result hero | Volt 160 `celebrate` | Workout name + done |
| Fuel | How much can I still eat? | Snap a meal (in hero) | kcal-left hero | `bowl` | The number left |
| Log meal | Add what I ate | Save meal | none | `bowl` on the Snap tile | Log meal |
| Meal result | Is this right? | Save meal | none | user's photo in dark frame | Meal name |
| History | How did my week go? | none | none | chart | Avg per day |
| Progress | Am I changing? | Log weight | Trend hero (lilac) | `run` | Weight change |
| Compare | Before vs now | Add a photo | none | user photos | Compare |
| Goal | When do I get there? | Log weight | Date hero | `run` | Goal date |
| Strength map | How strong am I? | Start workout | Overall hero | `curl` | Overall tier |
| Tier ladder | What comes next? | none | Current tier card | tier badge | Your tier |
| Kinetic Rank | Keep my streak | Train today | none | streak ring; Volt on unlock | N day streak |
| Check-in | Tell the coach how I feel | Update my day | none | Volt 72 | How are you today? |
| Check-in result | What changed? | Looks good | Plan card | `rest` when lighter, else `press` | Plan stays / Lighter day |
| Rebuild | Fix my week | Apply | Week hero | `rest` | New week |
| Plan chat | Ask for a change | Send | none | Volt 48 | What should I change? |
| Alerts | What did I miss? | none | none | EmptyState | Alerts |
| You | My account | none | none | avatar | Name |
| Personal details | Fix my numbers | none | none | none | Details |

Today, as built in this ticket: header (unchanged, wave 2) → week strip → Volt + his line →
lime hero (`Today` tag, workout name, `45 min · 11 sets`, squat cutout, `Start workout` +
`Swap` on their own row) → two tiles (`Train 45 min`, `Fuel left 3,200 kcal` with bars) →
routine rail → fuel row → the rest. Wave 2: header down to title + bell + avatar (streak
and rank move into one tile), routine cards without `3×8–12`, fuel row merged into the Fuel
tile.

## 9. Copy rules for simple users

| ID | Rule |
|---|---|
| C-1 | One screen, one action. If there are two real choices, one is `primary` and one is `ghost`. |
| C-2 | Headlines ≤ 8 words, 2 lines at most. Button labels ≤ 3 words, verb first. Tags ≤ 2 words. |
| C-3 | Number first, then the unit, then nothing: `3,200 kcal left`. One format per unit everywhere. |
| C-4 | Words a 12-year-old knows. Banned → use instead: `Recomp` → `Tone up`; `Calibrating` → `Learning your pace`; `Volume` → `Total sets`; `Fatigue` → `Tiredness`; `Unranked` → `Log a lift to get ranked`; `3×8–12` → `3 sets of 8 to 12`; `Guess` → `Estimate`; `RPE` → `How hard?`. |
| C-5 | Say what happens next, not what the system is: `Start workout`, not `Session`. |
| C-6 | No `N/A`, no lone `—`, no lone `0`. Empty value = the action that fills it. |
| C-7 | Errors: what happened + what to do, ≤ 10 words, with `Try again`. No codes. |
| C-8 | No exclamation marks, no emoji, no hype (`unlock`, `supercharge`, `AI-powered`). Short strings end without a period. |
| C-9 | Volt talks like a strict coach on your side: short, direct, never insulting. `45 minutes. No excuses`. Volt's line ≤ 8 words (test-enforced for Today). |
| C-10 | Explanations go behind an `(i)` button, one sentence ≤ 12 words. |
| C-11 | Trial and price wording follows `paywall-prices.ts` / `paywall-legal.ts` exactly; design does not rewrite it. |

## 10. Break-proof: screens touched in this ticket

| Screen | Case | Covered by |
|---|---|---|
| Today | No plan / rest day (`workout` null) | Hero shows `Rest day` tag, `rest` cutout, only `Swap`; `todayCoach` rest line (unit test). |
| Today | Workout done | `Done today` tag, Volt `celebrate`, Train bar full (`todayCoach`, `todayPose` tests). |
| Today | Minutes 0, NaN, sets 0 | `heroStats` returns null, tile shows a dash + `rest day` (unit test). |
| Today | No kcal target (new account, offline first run) | Fuel tile shows a dash, no bar; label reads `No calorie target yet`. Reason for no test: pure prop branch, covered by typecheck and the e2e screenshot. |
| Today | Over target | Tile label `Over by`, number = `overBy`, bar full (`fillFraction` clamps, unit test). |
| Today | Long workout title, 320–375 pt width | Title is 2 lines + `fit`; cutout shrinks to 104 pt (`heroLayout`, existing test); actions are on their own row. |
| Today | Reduced motion | `Enter` returns no entering animation, bars and numbers render final values, Volt static (`staggerDelay` test; e2e reduced-motion run is the r4 sweep flow). |
| Today | Offline / API down | Unchanged data path (stores, hooks untouched); screen renders cached values. No new network calls. |
| Today | Onboarding state × plan | Today is only reachable for an entitled, onboarded user (gates untouched). |
| Today | e2e selectors | `Start workout`, `Why this workout?`, `Ask the coach`, `Swap today's workout` labels kept. |
| Welcome | Signed-in user returning | `handleAccount` logic unchanged (`finishAfterAuth("existing")`). |
| Welcome | iPhone SE height | Volt 160 pt below 700 pt height; footer in the sticky zone. |
| Welcome | Reduced motion | No entrance, no hop. |
| Welcome | e2e selectors | `Let's go`, `I have an account` kept (onboarding-fresh passes). |
| Paywall hero | Short phone | Cutout 112 pt + `heading` role so the annual price stays above the fold (Guideline 3.1.2). |
| Paywall hero | Purchase / restore / eligibility logic | Not touched: only `PaywallHero.tsx` changed. |
| Paywall hero | Reduced motion | Static. |
| Volt | Unknown pose string from storage or server | `toPose` falls back to `idle` (unit test). |
| Volt | Pose changes twice quickly | Animations are cancelled and retargeted; a timeout guarantees the final image. |
| Volt | Asset missing or too heavy | `volt-poses.test.ts` fails the build (file exists, ≤ 60 KB). |
| Sheet / Screen | No home indicator, bad insets | `screenLayout` clamps (unit tests). |

## 11. Wave 2 guide and open questions

Migrate one screen per ticket: replace the shell with `Screen` (+ `ScreenHeader`, footer),
swap local buttons / cards / chips for the kit, apply the row in §7.3 and §8, run the copy
rules, then delete what the screen no longer uses from `@/ui` and `ui/visual`. Order by
traffic: Fuel, Live workout, Workout complete, Progress, You, onboarding quiz shell, then the
rest. `@/ui/Button`, `LimeCta`, `Card`, `Chip`, `ScreenScroll`, `ui/visual/HeroCard` and
`StatTile` are retired when their last user is gone.

Open questions for the owner:

1. **Canvas colour.** Stay on `#131313` (matches the site and the shipped clips) or go to a true near-black (`#0b0b0b`)? Going darker means updating the site and re-rendering or dropping the five MP4 clips.
2. **Old Volt clips.** Closed in AMI-230: the four Volt clips and the SVG Volt are gone. `tier-sweep` (a badge sweep, no character) stays.
3. **Paywall promise.** Proposed headline `A coach that plans every day` instead of `Your week, adaptive.` Needs owner sign-off (and the site should match).
4. **Trainer avatars.** Six photo avatars break the cutout rule. Generate six cutout portraits on lilac discs?
5. **Missed-day Volt.** The API does not report "missed yesterday's planned session". `todayCoach` accepts it; a small API field is needed before `sad` can show on Today.
6. **Volt's lime.** The render is slightly greener than `#cbf150`. Acceptable, or colour-match in a second generation pass?
