# Round 6: discoverability, first-run guide, history hub, My workouts (AMI-234)

Design only. No code in this ticket. Builds on `docs/02-design/r5-revamp.md` (kit, Volt, motion,
copy rules) and `docs/03-engineering/ai-paywall.md` (free = no AI, AI only on a tap, Pro only).
Nothing here changes a colour, a radius, the dock or the paywall rules.

Owner feedback, 2026-12-03: a new user cannot find the AI coach, the rebuild, the history, or a
way to make a workout of their own (by hand or by asking the AI). The meal-plan builder is
hidden. `AI credits 0 · Resets Jan 1` reads as "AI is broken".

## 0. What is wrong today (from the code on `main`)

| Problem | Where it is now | Why a new user misses it |
|---|---|---|
| Coach chat | Today hero → small `(i)` button → popover → `Ask the coach`; Fuel → `…` menu → `Ask the coach` | Two hidden taps behind an info icon. The screen is called `Plan chat`. |
| Rebuild | `RebuildRow` on You, shown only after the user edits training prefs; check-in result | No permanent entry anywhere. |
| AI meal plan | Fuel → `…` menu | The product promise sits in an overflow menu. |
| History | Progress → last row (`/(tabs)/history`), and Fuel. Meals only. | No workouts, weight or check-ins. The dock lights `Fuel` while it is open. |
| Own workouts | Does not exist | Exercise hub can only add a lift to today's session. |
| Credits | You → ring tile shows `0` + `Resets <date>` for a non-Pro account | Reads as a fault. Breaks C-6 (no lone `0`). |
| `/coach` route | It is the daily check-in, not the coach | The name misleads builders; keep the route, never label it "coach" in the UI. |

Who can be "free" inside the tabs: the tab guard sends unentitled users to the paywall, so free
users reach Today only by (1) the `__DEV__` paywall soft-skip (the owner's case), (2) Pro that
lapsed mid-session, (3) a late webhook (`activating`). The free design below covers all three
and is ready if the owner later opens the tabs to free users (open question 1).

## 1. Jobs, ranked

Taps are counted from Today, first screen, no scrolling unless stated.

| # | Job | Lives in | Taps | Entry label | Free | Pro / trial |
|---|---|---|---|---|---|---|
| 1 | Start today's workout | Today lime hero | 1 | `Start workout` | Works | Works |
| 2 | Ask the coach anything | Coach chat `/(tabs)/plan-chat`, titled `Ask Volt` | 1 | `Ask Volt` (the Volt bar) | Bar shows a `Pro` tag; tap opens the Pro sheet | Opens chat |
| 3 | Build or rebuild my week | Rebuild `/(tabs)/rebuild` | 1 | `Rebuild week` (tile) | `Pro` tag; Pro sheet | Opens the preview (AI runs on this tap) |
| 4 | Get a meal plan | Fuel → `Today's meals` | 1 | `Meal plan` (tile) | Opens Fuel; the no-AI plan is there; `Build with Volt` shows a `Pro` tag | Opens Fuel; `Build with Volt` runs AI |
| 5 | Log or scan a meal | Fuel hero / Log meal | 2 | `Snap a meal`, `Log by hand` | Log by hand works; snap shows the Pro sheet | Both work |
| 6 | See my history | History hub `/(tabs)/history` | 2 | Progress → `History` (first row under the hero); also week strip day → `All history` | Works (no AI) | Works |
| 7 | Make my own workout | My workouts `/templates` | 1 | `My workouts` (tile) → `New workout` | Works by hand (no AI) | Works |
| 8 | Ask Volt to make a workout | `/templates/ask` | 2 | `My workouts` → `Ask Volt`; or chat chip `Make a workout` | `Pro` tag; Pro sheet | AI draft → `Save workout` |
| 9 | Change goal, trainer, settings | You | 1 (dock or header avatar) | `You` | Works | Works |

Rule for every row: the label is the same word everywhere it appears (`Ask Volt`, `Rebuild week`,
`Meal plan`, `My workouts`, `History`). One term per thing.

## 2. Today IA

Budget: one lime hero + the Volt bar + one row of three action tiles on the first screen.
The Volt bar is not a new element; it is today's `CoachLine` made tappable. So the net change
is one row.

Order, top to bottom:

1. Header (unchanged): `Today`, bell, avatar.
2. Week strip (unchanged). Day sheet gains one ghost button `All history`.
3. **Volt bar** (replaces `CoachLine`): Volt 56 pt, his line (`subhead`, 1 line + `fit` on small
   phones, else 2), then a second line `Ask Volt` in `bodySm` muted with a chevron. The whole
   row is one button → coach chat. `accessibilityLabel`: `Coach: <line>. Ask Volt`.
4. Lime hero (unchanged): `Start workout` + `Swap`. The `(i)` popover keeps `Why this workout?`
   but its `Ask the coach` action is renamed `Ask Volt` (same destination).
5. **Action row**: three equal tiles (`Card` `surface`, `tile`, 88 pt tall, icon 24 pt above a
   `buttonSm` label, label may wrap to 2 lines): `Rebuild week` · `Meal plan` · `My workouts`.
6. Train / Fuel stat tiles, routine rail, rows, next step, checklist (unchanged, now lower).

Why these three, and why tiles: the owner named four things he could not find (coach, rebuild,
meal plan, own workouts). Coach is the most frequent and the most "trainer", so it gets the
bar next to Volt's face. The other three are the tiles. History is a "look back" job, not a
"do now" job, so it stays one tab away (Progress) plus the day sheet. A scrolling rail of
actions was rejected: hidden items are the current problem. A floating chat button was
rejected: it would sit on content and break L-1.

What is visible without scrolling:

| User | First screen |
|---|---|
| (a) Brand-new Pro (first Today visit) | The first-run guide sheet opens over Today (§3). Under it: header, week strip, Volt bar with `Your week is ready. Ask me anything`, hero, action row. |
| (b) Returning Pro | Header, week strip, Volt bar with the day's line (`todayCoach`, unchanged), hero, action row. No sheet. |
| (c) Free | Same layout, nothing removed. Volt bar second line reads `Ask Volt` + a lilac `Pro` tag. `Rebuild week` tile carries a `Pro` tag in its top-right corner. `Meal plan` and `My workouts` carry no tag (they open working no-AI screens). No number, no "0", no "locked" wall. |

Small phone (height < 700 pt): hero shrinks its cutout first (L-12, existing `heroLayout`), Volt
goes to 48 pt, the Volt bar is one line + `Ask Volt`. The action row must be fully visible
above the dock on iPhone SE with the hero present; the stat tiles may start below the fold but
must show ≥ 40% (L-13). If they cannot, the week strip loses its month label row before
anything else shrinks.

Rest day and done states: the hero changes as today; the Volt bar and the action row do not
move. On a rest day the Volt line becomes `Rest day. Want a meal plan?`, still ≤ 8 words.

Volt lines for the bar (all ≤ 8 words, test-enforced like today's):

| State | Line | Pose |
|---|---|---|
| First visit | Your week is ready. Ask me anything | idle |
| Workout due | existing `todayCoach` line | existing |
| Done | existing | celebrate |
| Missed yesterday | existing | sad |
| Rest day | Rest day. Want a meal plan? | rest |
| Free | Your plan is ready. Let's train | idle |

## 3. First-run guide

Decision: **one sheet, four tappable rows, shown once.** Not a multi-step tour (a tour shows;
the user should do), and not a permanent checklist card (Today already has a goal checklist,
and a second one would be clutter). Each row is a real button that goes to the real place,
so the guide is also a menu.

Sheet: kit `Sheet`, title `Here is how I help` (`heading`), Volt 72 pt `idle` at the top-left
of the body (on the dark sheet, never on lime), hops once on open. Four `ListRow`s, 64 pt,
icon tile + title + one line:

| Row title | Line (≤ 8 words) | Goes to | Free |
|---|---|---|---|
| Ask Volt | Ask me anything about training | Coach chat | `Pro` tag → Pro sheet |
| Rebuild week | Missed days? I rebuild your week | Rebuild | `Pro` tag → Pro sheet |
| Meal plan | I plan your meals every day | Fuel, scrolled to `Today's meals` | Opens Fuel |
| My workouts | Make your own, or ask me | `/templates` | Opens list |

Footer: `Start training` (primary, closes the sheet) and nothing else. Below the rows, one
`bodySm` muted line: `Find this later in You`.

Behaviour:

- **When it shows:** first time Today gains focus for this user id after onboarding is
  complete, and only if the personalise-after-purchase job is not on screen. Delay 400 ms
  after the Today entrance so it does not fight it. Never on a deep link that lands elsewhere.
- **How it is dismissed:** `Start training`, the close button, the backdrop, a swipe down, or
  tapping a row (the row navigates after the sheet has closed, using `Sheet.onClosed`, the
  same pattern as `AiLimitSheet`).
- **Never repeats:** any dismissal writes `guideSeenAt` for the user id (local key-value,
  same store family as other device keys). It is written on open, not on close, so a crash
  or a kill does not show it twice. A user who reinstalls sees it once more; that is fine.
- **Existing users on upgrade:** they see it once too (the flag does not exist yet). That is
  wanted: the owner himself could not find these.
- **Re-open:** You → Settings card → row `How Mirra works` → the same content as a pushed
  screen `/(tabs)/guide` (dock hidden), Volt 160 pt `idle`, same four rows, no footer button.
- **After the sheet:** Volt in the Today bar hops once (`cheer` for 600 ms, then the day's pose).
- **VoiceOver:** sheet title is announced; rows read `title. line. button`.
- **Sheet stack:** opened through `sheetStack.presentAfterSheets` so it never collides with
  the alerts soft-ask sheet. Order on first visit: guide first, soft-ask on the next focus.

## 4. Free-user states and the credits display

Rules:

1. **A free account never sees a number of credits, a ring, or a reset date.**
2. Locked AI entry points stay visible, in place, with a lilac `Pro` tag (kit `Tag`, tone
   `lilac`). They are never greyed out or hidden.
3. Tapping a locked entry opens the existing `AiLimitSheet` kind `pro` directly from the
   client check (`useIsPro()`), without first firing a request that will 403. The server
   still decides: any 403 `pro_required` keeps going through `handleAiGateError`.
4. The sheet's button is `See plans` → `/(onboarding)/paywall`. In Expo Go / `__DEV__` the
   paywall already offers the dev trial (`POST /v1/credits/dev/entitlement`); nothing new.
5. Wording: the brief said `Unlock with Pro`. Copy rule C-8 bans `unlock`. This spec uses the
   `Pro` tag on the entry and `See plans` / `Get Pro` on buttons. Owner may overrule (open
   question 2).

You → AI tile, by state:

| State | Tile |
|---|---|
| Pro / trial / grace, credits loaded | Ring (lilac) with the number left. Title `AI credits`. Line `312 left · resets Jan 1`. Tap → sheet `What a credit buys` (below). |
| Pro, credits not loaded | No ring number. Title `AI credits`. Line `Tap to refresh`. (As today.) |
| Pro, 0 left | Ring empty. Line `Used up · resets Jan 1` in `danger`. Tap → existing out-of-credits sheet. |
| Free (`useIsPro()` false) | No ring. Volt 48 pt `idle` in the leading slot. Title `AI coach`. Line `Part of Mirra Pro`. Trailing `Pro` tag. Tap → Pro sheet. |
| Activating (receipt held, server not yet) | No ring. Title `AI coach`. Line `Turning on your Pro`. Tap → existing `activating` sheet. |

`What a credit buys` sheet (Pro only): title `AI credits`, one line `400 a month. They reset
on the 1st`, then five rows built from the API's `CREDIT_COSTS` (never hard-coded in the UI;
the app reads them from `GET /v1/credits`, see §10):

| Row | Value |
|---|---|
| Coach reply | 1 |
| Meal scan | 1 |
| Recipe | 2 |
| Meal plan | 3 |
| New week | 5 |
| New workout | cost of `POST /v1/templates/ai` |

Inside the coach chat the existing quota line (`N AI replies left today`) stays for Pro and is
never rendered for free.

Free view of the other screens:

| Screen | Free state |
|---|---|
| Coach chat (reached by deep link) | Volt 160 `idle`, line `I coach Pro members`, button `See plans`. Chips and composer are not rendered. |
| Rebuild (deep link) | Volt 160 `idle`, line `Rebuilds are part of Pro`, button `See plans`. No request. |
| Fuel `Today's meals` | No-AI plan shows. Button `Build with Volt` + `Pro` tag → Pro sheet. |
| My workouts | List and hand-made workouts work. `Ask Volt` row has a `Pro` tag → Pro sheet. |
| Meal snap | Unchanged (existing gate). |

## 5. History hub

One place: **Progress → `History`**, route `/(tabs)/history` (kept, so Fuel's link and deep
links still work). The row moves from the bottom of Progress to directly under the weight
hero. The dock lights `Progress` while History is open (today it lights `Fuel`). Back goes
to where the user came from (Progress, Fuel, or Today's day sheet).

Screen: pushed `ScreenHeader` title `History`, then one row of four chips (they fit one row at
320 pt; if not, wrap, L-7): `Workouts` · `Meals` · `Weight` · `Check-ins`. Default
`Workouts`; Fuel's link opens with `?tab=meals`. Under the chips, the existing range control
(`Week` / `Month`) and date stepper apply to every filter.

| Filter | Top of list | Row (64 pt `ListRow`) | Row tap | Source |
|---|---|---|---|---|
| Workouts | Two `StatTile`s: `Workouts` count, `Total sets` | Leading: date tile (`Mon` / `12`). Title: workout name. Line: `45 min · 11 sets`. Trailing: `Tag` `Done` or nothing. Hand-made sessions show the template name. | Existing day sheet for that date | `GET /v1/workouts/sessions` (exists; needs a date range + cursor) |
| Meals | The current nutrition history, unchanged (chart, KPI tiles, macros, recent meals) | as today | as today | as today |
| Weight | `TrendLine` (reuse from Progress) | Title: `79.6 kg`. Line: date. Trailing: change vs the entry before (`−0.4`). | none | `GET /v1/weight` (exists) |
| Check-ins | none | Title: verdict (`Lighter day` / `Plan stays`). Line: date · sleep · energy in plain words. | none | **new** `GET /v1/check-ins?from&to` |

One more row at the end of `Workouts`: `Strength map` → `/strength` (it is strength history;
it already has its own screen).

Empty states (kit `EmptyState`, Volt 160 pt, **`rest` pose**, one line, one button):

| Filter | Line | Button |
|---|---|---|
| Workouts | No workouts yet | `Start workout` |
| Meals | No meals yet | `Log a meal` |
| Weight | No weigh-ins yet | `Log weight` |
| Check-ins | No check-ins yet | `Check in` |

(This replaces the r5 History line `Nothing logged this week` + `think` pose.)

Error: `Couldn't load history` + `Try again`, Volt `sad` only if the whole list failed.
Offline: cached rows + the existing offline hint in the date stepper.

Entry from Today: tap a day in the week strip → day sheet → ghost button `All history`
(opens the hub on `Workouts`, anchored to that week).

## 6. My workouts (templates)

Name in the UI: **My workouts**. A single one is a **workout**. The word "template" is never
shown (C-4).

### 6.1 Where

- Today action tile `My workouts` → `/templates`.
- Exercise tab: a `My workouts` section at the top of the list header (above `For today`),
  browsing mode only: a horizontal rail (L-7) of workout cards, first card is `New workout`.
  Section header has `See all` → `/templates`.
- Workout complete: ghost button `Save as my workout` under `Done`.
- Coach chat chip `Make a workout` → `/templates/ask`.

Routes live outside the tab group (`app/templates/`), so the dock is hidden and back is a
normal stack pop.

### 6.2 Screens

| Screen | Route | Job | Primary action | Volt / picture |
|---|---|---|---|---|
| List | `/templates` | Pick or make a workout | `New workout` (sticky) | none when filled; EmptyState when empty |
| Editor | `/templates/new`, `/templates/[id]` | Build it | `Save workout` (sticky) | none |
| Add exercises | `/templates/pick` (modal) | Find lifts | `Add 3` (sticky, count updates) | none |
| Ask Volt | `/templates/ask` | Let Volt make one | `Build it` → then `Save workout` | Volt 72 `think` → `cheer` |

**List.** Header `My workouts`. First row (always): `Ask Volt` (`ListRow`, Volt 48 in the
leading slot, line `Tell me what you want`, `Pro` tag when free). Then one card per workout:
name (`subhead`), `6 exercises · about 45 min`, a `Tag` `Volt made` when `source = ai`,
trailing `…` button. Card tap → detail sheet: exercise list + `Start workout` (primary) +
`Edit` (secondary). `…` → sheet rows: `Edit`, `Duplicate`, `Delete`. Sorted by `updatedAt`
desc. Empty: Volt 160 `idle`, `No workouts yet`, button `New workout`; the `Ask Volt` row
stays above it.

**Editor.** One screen, top to bottom:

1. Name field (kit `Field`), placeholder `Push day`, required, 1–40 characters. Autofocus on new.
2. Exercise rows, in order. Each: name, `3 sets · 8 to 12 reps · rest 90 s`, drag handle,
   remove (`×`, 44 pt). Row tap → sheet with three steppers: `Sets` (1–10), `Reps` (min and
   max, 1–50, min ≤ max), `Rest` (0–300 s, steps of 15), and an optional note (≤ 80 characters).
   Defaults for a new row: 3 sets, 8–12 reps, 90 s.
3. Row `Add exercises` (secondary button, always under the last row) → picker.
4. Sticky `Save workout`. Disabled until there is a name and ≥ 1 exercise. `loading` while saving.

Leaving with unsaved changes: alert `Discard changes?` → `Keep editing` / `Discard`.
Limits (shown only when hit, as a notice line): 20 exercises per workout, 30 workouts.

**Add exercises.** Reuses the hub's search, body-part chips and `ExerciseRow` with a check
action instead of `+`. Multi-select; picked rows show a lime check (K pop). Sticky button
`Add 3`; with none picked it reads `Add exercises` and is disabled.

**Ask Volt (Pro).** Volt 72 `idle`, line `What kind of workout?`. Two chip groups, wrap, one
pick each: focus (`Push`, `Pull`, `Legs`, `Full body`, `Core`) and time (`30 min`, `45 min`,
`60 min`). Optional text field `Anything else?` (≤ 200 characters). Sticky `Build it` (this tap
is the explicit AI tap; label under it for Pro: `Uses <n> credits`). While it runs: Volt
`think`, line `Building your workout`. Result: a **draft card** (name + exercise rows as in
the editor, read-only) with `Save workout` (primary), `Edit first` (secondary → editor with
the draft, unsaved), `Try again` (ghost; a new AI call, says so: `Uses <n> credits`). The
draft is not stored until `Save workout`. Error: Volt `sad`, `Couldn't build it`, `Try again`.
Provider down → API returns a heuristic draft; the card shows it the same way, without the
`Volt made` tag.

**Start from a workout.** `Start workout` on the detail sheet → `POST /v1/templates/:id/start`
→ live workout with those exercises. It is an extra session for today: it does not edit the
week plan, and it counts for today's attendance and streak. If a live session is already
open: alert `Finish your current workout first` → `Resume` / `Cancel`.

**Save from workout complete.** `Save as my workout` → sheet with the name field prefilled
with the session title → `Save workout`. Uses the session's exercises with the target sets,
reps and rest. After saving the button becomes a `Tag` `Saved`. Hidden when the session has
0 exercises. Offline: button `loading` → error line `Couldn't save. Try again`.

**Delete.** Alert `Delete this workout?` `Delete` (destructive) / `Cancel`. Past sessions keep
their own title; nothing in History changes.

**Duplicate.** Creates `<name> copy` (clipped to 40 characters) and opens it in the editor.

### 6.3 Data the app needs (API is designed in parallel)

Assumed: `template { id, name, exercises: [{ exerciseId, sets, repsMin, repsMax, restSec,
note? }], source: "manual" | "ai", createdAt, updatedAt }`, CRUD, `POST /v1/templates/ai`
(Pro), start-from-template. Asks from design:

1. `GET /v1/templates` returns each exercise with `name`, `primaryMuscle`, `thumbKey` joined
   in (the list and editor must render without N catalog calls) and `estimatedMin`.
2. `POST /v1/templates/ai` body `{ focus, minutes, note? }`, returns a **draft, not saved**
   (`{ draft: template-without-id, source: "ai" | "heuristic", creditsCharged }`). Saving is
   the normal `POST /v1/templates` with `source: "ai"`. Dedupe + `Idempotency-Key` as other
   AI routes; free → 403 `pro_required`.
3. `POST /v1/templates/:id/start` returns the same shape as `POST /v1/workouts/sessions`, and
   the session keeps `templateId` + the name as its title (History row).
4. `POST /v1/templates` accepts `fromSessionId` (save from workout complete), or the app
   sends the exercise list; either is fine, pick one.
5. Limits (30 workouts, 20 exercises, name 40) come from the server and are in the admin
   console (AGENTS rule 6). 409 on the limit with a code the app maps to a notice.
6. An exercise removed from the catalog: the template row still returns `name`, flagged
   `missing: true`; the app shows it greyed with `Not available` and lets the user remove it.
7. `GET /v1/credits` adds `costs` (the `CREDIT_COSTS` map incl. the template feature) and the
   monthly grant, for the credits sheet (§4).
8. `GET /v1/check-ins?from&to&cursor` and a date range + cursor on `GET /v1/workouts/sessions`
   (§5).

## 7. Coach chat entry

- **Where:** the same screen as today, `/(tabs)/plan-chat`, dock hidden. Title changes from
  `Plan chat` to `Ask Volt`. The route name stays (deep links, e2e).
- **Entries:** Today Volt bar (1 tap), guide sheet, hero `(i)` popover, Fuel plan menu,
  Rebuild's chat link. All say `Ask Volt`.
- **Empty chat:** Volt 72 `idle`, line `What do you need?`, then **four teaching chips**,
  wrapped (not a rail), each with a small icon:

| Chip | What happens on tap | Result becomes |
|---|---|---|
| `Build a 3-day plan` | Opens Rebuild preview (`/(tabs)/rebuild`); the day count comes from the user's schedule, the chip text is fixed | `Apply` on Rebuild → the week |
| `Make a meal plan` | Opens Fuel at `Today's meals` and starts `Build with Volt` (AI, explicit tap) | Plan replaces today's meals; `Rebalance` stays in the menu |
| `Swap today's leg day` (text uses today's real title: `Swap today's push day`; rest day: `Change this week`) | Sends the message to `POST /v1/coach/revise` | Existing proposal card → `Apply` → the week |
| `Make a workout` | Opens `/templates/ask` | Draft card → `Save workout` → My workouts |

- After the first message the four chips collapse to the existing quick-ask chips (`No
  cables`, `Shorter session`, …) above the composer. They are unchanged.
- Three of the four chips navigate to a dedicated screen instead of asking the model to guess
  intent. That keeps results predictable and cheap, and it means every AI result has exactly
  one way to become real: `Apply` (week), `Save workout` (My workouts), or the plan appearing
  in Fuel. Free typing still goes to `coach/revise` and returns a proposal card.
- Typed requests the coach cannot turn into a plan change (`make me a push workout`): the
  reply is one line plus one action button that opens the right screen (`Make a workout`).
  Needs `revise` to return a `suggest` action; until the API has it, the chips are the path
  (open question 5).

## 8. Navigation map

| Screen | Route | Group | Dock | Reached from | Back goes to |
|---|---|---|---|---|---|
| Today | `/(tabs)/today` | tab | yes | dock | — |
| Exercise | `/(tabs)/exercise` | tab | yes | dock | — |
| Fuel | `/(tabs)/fuel` | tab | yes | dock, `Meal plan` tile | — |
| Progress | `/(tabs)/progress` | tab | yes | dock | — |
| You | `/(tabs)/you` | tab | yes | dock, Today avatar | — |
| Ask Volt (chat) | `/(tabs)/plan-chat` | tab stack | hidden | Volt bar, guide, `(i)`, Fuel menu, Rebuild | previous screen |
| Rebuild | `/(tabs)/rebuild` | tab stack | hidden | `Rebuild week` tile, guide, chat chip, You row, check-in result | previous screen |
| History | `/(tabs)/history` | tab stack | yes (lights Progress) | Progress row, day sheet, Fuel | previous screen; cold link → Progress |
| How Mirra works | `/(tabs)/guide` | tab stack | hidden | You → Settings | You |
| Check-in | `/(tabs)/coach` | tab stack | hidden | Today row, History empty state | previous screen |
| Log meal / Meal snap | `/(tabs)/log-meal`, `/(tabs)/meal-snap` | tab stack | hidden | Fuel | Fuel |
| Exercise detail | `/(tabs)/exercise-detail` | tab stack | hidden | Exercise, Today rail | previous screen |
| Compare, Alerts | `/(tabs)/compare`, `/(tabs)/alerts` | tab stack | as today | as today | previous screen |
| My workouts | `/templates` | root stack | none | Today tile, Exercise `See all`, guide | previous screen |
| Workout editor | `/templates/new`, `/templates/[id]` | root stack | none | list, draft `Edit first`, duplicate | list (confirm if unsaved) |
| Add exercises | `/templates/pick` | root modal | none | editor | editor |
| Ask Volt (workout) | `/templates/ask` | root stack | none | list row, chat chip | previous screen |
| Live / Complete | `/workout/live`, `/workout/complete` | root stack | none | hero, My workouts | as today (`Done` → Today) |
| Details, Goal, Strength, Rank | `/details`, `/goal`, `/strength`, `/kinetic-rank` | root stack | none | as today | previous screen |
| Paywall | `/(onboarding)/paywall` | onboarding | none | Pro sheet `See plans` | previous screen; after purchase → where the user was |

Cold deep link with no back stack: every pushed screen falls back to its home tab (History →
Progress, chat and Rebuild → Today, templates → Exercise).

## 9. Motion (r5 tokens only, transform and opacity)

| Screen | Entry | Feedback | State change |
|---|---|---|---|
| Today Volt bar | part of E index 0 | P on the whole bar | none (Volt breathing as today) |
| Today action row | E index 2 as one group (no per-tile stagger; seen many times a day) | P on a tile | none |
| Guide sheet | Sheet (420 ms `EASE.drawer`); Volt hops once; rows E, 50 ms apart | P on a row | on close: Today's Volt `cheer` 600 ms |
| History | E: chips, range, first 6 rows | S on a filter chip | list cross-fades 160 ms on filter or range change; no row stagger |
| My workouts list | E: first 6 cards | P on a card; sheet for `…` | saved card enters with E at the top; deleted card fades 160 ms |
| Editor | Nav only (user is mid-task) | D on stepper numbers; P on buttons; drag follows the finger | new exercise rows enter with E; `Save workout` → K on a check, then pop |
| Add exercises | Sheet / modal | K on the row check; button count D | none |
| Ask Volt (workout) | E: Volt, chips, button | S on chips; P on `Build it` | Volt `think` while building; draft card rises with E; Volt `cheer` hop on arrive; `success` haptic on save |
| Workout complete | unchanged | P on `Save as my workout` | button → `Saved` tag with K |
| You AI tile | unchanged | P | ring F for Pro; nothing for free |

Rejected: a pulsing or glowing `Ask Volt` bar (looping motion, rule 9); coach marks or a
spotlight overlay on Today (covers content, repeats badly); an animated lock icon on Pro tags;
confetti on template save.

Reduced motion: no hop, no entrance, no cross-fade; sheets keep a ≤ 160 ms fade; haptics stay.

## 10. Build: two tickets, no shared files

Merge order: **B first** (it only adds routes and one section), then **A** (it links to B's
routes by path). Both builders: one heavy job at a time (AGENTS rule 4), break-proof list
first (rule 5), `unslop` + `find-animation-opportunities` on every changed screen (rule 8),
files ≤ 300 lines, kit components only, copy in `src/content`.

### Ticket A (AMI-238): Find everything: Today, Ask Volt, guide, free states, History hub

Owns (in `apps/mobile`):

- `src/features/today/**` (Volt bar, action row, day sheet `All history`, guide trigger)
- `src/features/coach/**` (chat title, teaching chips, free states of chat and Rebuild)
- `src/features/you/**` (AI tile states, credits sheet, `How Mirra works` row)
- `src/features/history/**` (hub: filters, workouts / weight / check-ins lists, empty states)
- `src/features/progress/ProgressScreen.tsx` (History row moves up)
- `src/features/fuel/parts/PlanHeader.tsx`, `src/features/fuel/MealPlanSection.tsx` (`Build with Volt` button out of the menu, `Pro` tag, `?focus=plan`)
- new `src/features/guide/**`, new `app/(tabs)/guide.tsx`
- `app/(tabs)/_layout.tsx` (hide dock on `guide`), `src/ui/TabDock.tsx` (History lights Progress)
- `src/content/plan-chat.ts`, `history.ts`, `profile.ts`, `progress.ts`, `rebuild.ts`, new `guide.ts`
- `src/lib/api/` clients for check-ins list, sessions range, credits costs
- e2e: `e2e/maestro/discover-pro.yaml`, `discover-free.yaml`, `history.yaml`, and updates to `subflows/visual-today.yaml`, `visual-you.yaml`, `visual-progress.yaml`

Acceptance:

1. On Today, first screen, iPhone SE and a 6.1-inch phone: `Ask Volt`, `Start workout`, `Rebuild week`, `Meal plan`, `My workouts` are all visible without scrolling and nothing overlaps.
2. `Ask Volt` opens the chat in one tap. The chat title is `Ask Volt` and shows the four teaching chips when empty; each chip does what §7 says.
3. The guide sheet opens once on the first Today visit, closes by button, close, backdrop and row tap, and never opens again for that user. You → `How Mirra works` shows the same four rows.
4. A non-Pro account sees no credit number, no ring and no reset date anywhere. Every AI entry shows a `Pro` tag and opens the Pro sheet with no network request. `See plans` reaches the paywall.
5. Pro: the AI tile shows `<n> left · resets <date>`; tapping it lists what a credit buys from server data.
6. History has four filters with real rows, the four empty states use Volt `rest`, and the dock lights Progress. Fuel's link opens the `Meals` filter.
7. Existing e2e selectors still pass: `Start workout`, `Why this workout?`, `Swap today's workout`, `Message your coach`. `Ask the coach` is renamed; flows are updated in this ticket.
8. No AI call on mount or focus on any touched screen (`ai-gate.test.ts` extended).
9. Unit tests: Volt bar lines ≤ 8 words; guide flag (first run, second run, user switch, written on open); AI tile view model for all five states; history view models (empty, one row, pagination, offline).

e2e flows:

- `discover-pro.yaml` (seeded Pro): Today → guide sheet visible → `Start training` → relaunch → guide not visible → `Ask Volt` → chips visible → back → `Rebuild week` → preview visible → back → `Meal plan` → Fuel plan visible → You → `How Mirra works` → 4 rows.
- `discover-free.yaml` (seeded, no entitlement, dev paywall skip): Today shows `Pro` tag on the Volt bar and on `Rebuild week`; tap each → `AI coaching is part of Pro` sheet → `See plans` → paywall visible → back. You: assert `AI coach` visible and assert **not** visible `AI credits`, `Resets`.
- `history.yaml`: Progress → `History` → each filter → row or empty line visible; Today week day → `All history`.

### Ticket B (AMI-237): My workouts (templates)

Owns (in `apps/mobile`):

- new `src/features/templates/**` (store, list, editor, picker, Ask Volt, draft card, save-from-session)
- new `app/templates/index.tsx`, `new.tsx`, `[id].tsx`, `pick.tsx`, `ask.tsx`, `_layout.tsx`; `app/_layout.tsx` only if the root stack needs the group registered
- `src/features/exercise/ExerciseScreen.tsx`, `HubSections.tsx`, `ExerciseRow.tsx` (the `My workouts` rail; check action on the row)
- `src/features/workout/CompleteScreen.tsx`, `complete-model.ts` (`Save as my workout`)
- new `src/lib/api/templates.ts`, new `src/content/templates.ts`
- contract types for templates in the shared contracts package, agreed with the API engineer
- e2e: `e2e/maestro/templates.yaml`, update `exercise-hub.yaml`

B does not touch `features/today`, `features/coach`, `features/you`, `features/history`. A
reaches B only through the paths `/templates` and `/templates/ask`.

Acceptance:

1. Create by hand: name → add ≥ 1 exercise from the catalog → set sets, reps, rest → `Save workout` → the workout is in the list and survives a relaunch.
2. Edit, duplicate, delete work and match §6.2. Unsaved changes ask before leaving.
3. `Start workout` from a workout opens the live screen with exactly those exercises, sets, reps and rest; finishing it shows it in History under the workout's name; the week plan is unchanged.
4. `Save as my workout` on workout complete creates a workout with the session's exercises.
5. Ask Volt: Pro gets a draft card and `Save workout` stores it with the `Volt made` tag; nothing is stored before save; `Try again` and `Build it` are the only AI calls. Free sees the `Pro` tag and the Pro sheet with no request.
6. Limits, missing exercise, offline save, double-tap on save (one workout, not two), and a live session already open all behave as §6.2 says.
7. Exercise tab shows the `My workouts` rail only while browsing, and `New workout` first.
8. Unit tests: editor model (validation, defaults, reorder, limits), draft → template mapping, duplicate naming, start guard.

e2e flow `templates.yaml` (seeded Pro): Exercise → `New workout` → type name → `Add exercises` → pick 2 → `Add 2` → `Save workout` → card visible → open → `Start workout` → `Log set 1` → finish → `Save as my workout` → `Saved`; list → `…` → `Duplicate` → `Delete`. Then Ask Volt with the heuristic AI provider: `Build it` → draft → `Save workout` → `Volt made`.

## 11. Permutations to test

Sex changes the body-map figure and exercise thumbnails only; `prefer not to say` falls back
to the male figure today (confirm that is still wanted). `Expired` cannot enter the tabs in
production (paywall), so its row tests the redirect and a mid-session lapse.

| # | Plan | User | Sex | Workouts | History | Motion | Device | Must hold | Covered by |
|---|---|---|---|---|---|---|---|---|---|
| 1 | Pro | new | male | none | empty | on | 6.1 in | Guide once; all five entries above the fold; History empty states; My workouts empty | `discover-pro`, `history` |
| 2 | Pro | new | female | none | empty | on | SE | Same on 667 pt; nothing under the dock; female thumbnails in picker | `discover-pro` on `mirra-e2e-se` |
| 3 | Pro | returning | prefer-not | has | has | on | 6.1 in | No guide; rail shows workouts; History rows; credits `n left` | `discover-pro` (relaunch part), `templates` |
| 4 | Trial | new | female | none | empty | on | 6.1 in | Same as Pro; AI allowed; credits shown | unit (AI tile model) + `discover-pro` with trial seed |
| 5 | Trial | returning | male | has | has | reduced | SE | No hop, no entrance, sheets fade; layout same | reduced-motion sweep |
| 6 | Free (dev skip) | new | male | none | empty | on | 6.1 in | No number anywhere; `Pro` tags; Pro sheet; hand-made workout still works | `discover-free` |
| 7 | Free (dev skip) | returning | female | has | has | on | SE | Start from own workout works; History works; AI entries tagged | `discover-free` on SE |
| 8 | Free | returning | prefer-not | has | has | reduced | 6.1 in | Same, no motion | unit + manual pass |
| 9 | Expired | returning | male | has | has | on | 6.1 in | Cold start → paywall, not Today | existing `cold-start-route` tests |
| 10 | Pro → expired mid-session | returning | female | has | empty | on | 6.1 in | Next AI tap → 403 → Pro sheet; AI tile flips to `AI coach` after `/v1/me` refresh; workouts stay | `ai-gate.test.ts` |
| 11 | Activating (late webhook) | new | male | none | empty | on | 6.1 in | Tile `Turning on your Pro`; no free AI; guide still shows once | `ai-gate.test.ts` + unit |
| 12 | Pro, 0 credits | returning | male | has | has | on | 6.1 in | `Used up · resets <date>`; AI taps → credits sheet; hand-made workouts fine | unit (AI tile) |
| 13 | Pro | returning | female | 30 (max) | has | on | SE | `New workout` shows the limit notice; list scrolls; rail shows 40% of the next card | `templates` unit |
| 14 | Pro | returning | prefer-not | has, one with a removed exercise | has | reduced | 6.1 in | `Not available` row; start still works without it | unit |
| 15 | Pro, offline | returning | male | has (cached) | has (cached) | on | 6.1 in | Lists from cache; save shows error + retry; no auto retry loop | unit + manual |
| 16 | Pro, second account on the same phone | new | female | none | empty | on | 6.1 in | Guide flag is per user id: shows once for the new account | unit (guide flag) |

Other cases every builder lists in the break-proof note: double tap on every save and on
`Build it` (dedupe key), AI provider down (heuristic draft), VoiceOver order on Today's new
row, Dynamic Type 1.3× on the action tiles (labels wrap, never clip), long workout names
(40 characters, `fit`), 20 exercises in the editor on SE, app killed with the guide open.

## 12. Open questions for the owner

1. **Free users in the tabs.** Production sends every unpaid user to the paywall, so the free
   states are seen only in dev, on a mid-session lapse, or on a late webhook. Keep it that way,
   or let free users in with hand logging and tagged AI entries?
2. **Wording of the lock.** `Pro` tag + `See plans` (follows copy rule C-8), or the literal
   `Unlock with Pro`?
3. **Starting your own workout.** Proposed: it is an extra session and the week plan stays.
   Or should it replace today's planned workout?
4. **Hand-made workouts for free users.** Proposed: allowed (no AI cost). Or Pro only?
5. **Typed requests in chat** like `make me a push workout`: chips only for now, or have the
   API detect the intent and answer with a button?
6. **Guide for existing users.** Proposed: everyone sees it once after the update. Or new
   accounts only?
7. **Name.** `Ask Volt` everywhere, while the six trainer personas exist on You. Should the
   bar say the chosen trainer's name instead?
8. **Credit cost of an AI workout** (design assumes 2) and whether the monthly 400 is shown
   as a number or only as `left`.


## Owner and lead decisions (2026-12-03, final)

- Free users get into the app (tabs). Non-AI features work: plan preview, live workout logging, manual meal logging, history, hand-made templates. Every AI entry (Ask Volt, AI meal plan, Rebuild week, meal scan, AI workout) shows a lilac `Pro` tag and opens the paywall on tap, with no request sent. The paywall close (X) after onboarding lands on Today as a free user. Never show `0 credits` to a free user.
- Hand-made templates are free for everyone. AI templates are Pro only, 2 credits, one template per call (a multi-day split is the plan rebuild, not a template).
- Starting a template is an extra session; the weekly plan is never changed; finishing it marks the day active.
- Typed chat requests ("make me a push workout") must work for Pro: the coach/plan-chat AI may return a template draft action, rendered as a draft card with `Save workout`. Chips teach the phrasing.
- Entry label: `Ask Volt`. Existing users see the first-run guide once after the update.
- Templates use catalog lifts only (no custom `tag:*` lifts) and store no planned weight (the live workout suggests weight from history).
- Ticket order: AMI-236 (API + contracts + admin) and AMI-238 (home IA, guide, history, free-in-tabs) build in parallel; AMI-237 (templates mobile) starts when AMI-236 contracts are merged.
