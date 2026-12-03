# Round 5 audit: what is wrong with the app today (AMI-225)

Date: 2026-12-03. Build: `main` at `7d19438`. Device: headless iPhone simulator, 402 × 874 pt.

Source: `npm run e2e:visual` (23 screenshots, signed-in seeded user, empty data) and
`node e2e/scripts/e2e.mjs --platform ios --flows onboarding-fresh` (13 screenshots). Every
screenshot was read by eye. Artifacts are local only (`e2e/artifacts/ios-2026-12-03T05-25-06`,
`…T06-01-11`), not in git.

Limits of this audit: one screen size, one account state (new user, almost no data), no
VoiceOver pass, no iPhone SE run. Wave 2 must re-check each screen on a 375 × 667 pt device
and with full data (long names, 4-digit numbers, 7 logged meals).

Severity: **P0** content is hidden, cut or unusable. **P1** inconsistent or confusing enough
that a first-time user stops. **P2** looks unfinished. **P3** polish.

Totals: 55 findings. **P0 6 · P1 30 · P2 17 · P3 2**. The six P0 rows have three root causes:
cut chip label (A-01), dock over content (A-02), Volt ring cut by the screen edge (C-01).

## 1. Problems that repeat on many screens (fix once in the system)

| ID | Sev | Problem | Where seen | Fix in r5 |
|---|---|---|---|---|
| A-01 | P0 | Hero chip label is cut by its own pill: the last letter touches or crosses the right edge (`TODAY'S FOCUS`, `LEFT TODAY`, `79 KG GOAL`). | Today, Fuel, Goal | `Tag` in the kit: padding on the pill, pill never shrinks. Old `HeroCard` chip retired. |
| A-02 | P0 | The floating tab dock covers live content on the first screen: a row and its button sit half under the dock. | Today (`+ Log fuel`, weekly row), Fuel (`No meals yet` + `SNAP ONE`), History (`Meals` heading is cut to `Mea`), You (`Plan` row, `Location` row) | `Screen dock`: body ends 96 pt + home indicator above the bottom. Wave 2 also plans each tab so the first screen ends on a whole card. |
| A-03 | P1 | Header row sits at a different height on almost every screen, and has three different title styles (large left, small centred, none). Close / back button y: 142, 162 or 174 px in the screenshots. | Alerts, Check-in, Rebuild, Complete, Fuel, History, Goal, Details, You | `ScreenHeader` (one 44 pt row) inside `Screen header`. Tab roots = big left title. Pushed = centred 17 pt title. |
| A-04 | P1 | Too many button styles: lime pill 56, lime pill 44, lime pill 52, dark pill, outlined pill (`Fix`, `Continue with Google`), tiny caps pill (`+ LOG`, `SNAP ONE`, `ADD PHOTO`, `+250`), text link. Label size changes between 12 and 16. | Everywhere | One `Button`: 4 variants × 2 heights (56 sticky, 48 in-card). Caps mini-pills removed. |
| A-05 | P1 | Primary action is in a different place on each screen: sticky bottom (Check-in), middle of the screen (Complete `Done`, Compare `Add photo`), inside the hero (Today, Fuel), top right (Log meal `Save`). | Complete, Compare, Log meal | Sticky CTA zone in `Screen footer`. One primary action per screen, always there. |
| A-06 | P1 | Empty screens are a small sentence in a large black area. Volt is 40 pt and grey text sits beside him. | Alerts, Progress, Compare, History, Muscle detail sheet, Plan chat | `EmptyState`: Volt at 160 pt, one line, one button. |
| A-07 | P1 | Placeholder values read as real data or as an error: `N/A` (4 times on History), `—` as a number (`— kg`, `— KG`), `0%`, `0` rank. | History, Progress, Exercise detail, Strength, Fuel, You | Copy rule C-6: no `N/A`. An empty stat shows the action (`Log weight`) instead of a number. |
| A-08 | P1 | Photos with busy gym or table backgrounds (owner rule: cutouts only). | Today hero + target tiles + routine, Exercise detail hero, Meal result, Paywall hero, Rebuild rows, trainer avatars | Cutouts on lime / lilac cards (§5 of the spec). Exercise demo media stays a photo/video inside a plain dark frame. |
| A-09 | P1 | Jargon a non-gym person will not understand: `Calibrating`, `Recomp`, `Volume 100%`, `Fatigue 0%`, `3×8–12`, `Spark 0/7`, `Guess`, `Heads up`, `Unranked`, `Locked · 0/8`. | Progress, Goal, You, Check-in result, Rebuild, Today, Meal result, Rank | Copy rules §6 of the spec + per-screen copy in the screen table. |
| A-10 | P2 | Lime glow / coloured shadow under CTAs and around Volt. | Exercise detail `Add to session`, Volt in onboarding and check-in | No glows. Depth = surface step + hairline. |
| A-11 | P2 | Two or more lime blocks compete on one screen. | Fuel (hero + `Plan my meals`), Log meal (`Breakfast` + `Snap` + `Save` + `Save meal`), Goal (hero + CTA) | One lime moment per screen plus the sticky CTA. Selected chips are the only other lime. |
| A-12 | P2 | Horizontal chip rows are cut mid-chip at the screen edge with no hint that they scroll. | Alerts filters, Log meal meal types, Quick add, Trainer row on You | Rail rule L-7: last visible item shows 40% so the cut reads as "more". |
| A-13 | P2 | Body and label text at 11–12 pt for things the user must read (`sets total`, `kcal target`, units, `Due Sunday`). | Most screens | Type rule: nothing a user must read below 14 pt. |
| A-14 | P3 | Screens appear with no entrance; numbers and bars jump to their values. Some screens have count-up, most do not. | All but Fuel hero | Motion table §7 of the spec. |

## 2. Per-screen findings

### Onboarding

| ID | Sev | Screen | Problem |
|---|---|---|---|
| O-01 | P1 | Welcome | Volt is a plain blob with a glow; the 7 lime pills under him mean nothing yet. The bottom 40% is empty. `Let's go` label is 14 pt. |
| O-02 | P1 | Quiz steps with `Next` | `Next` is a 44 pt lime pill; Welcome is 56 and Week reveal is 52. Three heights in one flow. |
| O-03 | P1 | Goal | `Recomp` is not a word a beginner knows. Five options in a 2 × 2 + 1 grid: the fifth looks like a different kind of thing. |
| O-04 | P2 | Reflect screens (`3 days`, `1,460 kcal`, `Mar 26`, `High protein`) | No button and no hint that the screen moves on by itself. The lower half is empty. The row of 7 dots is not explained. |
| O-05 | P2 | Sex | `Your sex, for the math?` reads oddly. |
| O-06 | P1 | Timeline | The main action `Hold to commit` is a dark pill, so the screen has no lime action; `Not now` looks equal to it. A first-time user does not know a hold is needed. |
| O-07 | P1 | Auth | `Continue with Google` is an outlined pill, a style used nowhere else. The dev-only lime line sits where a user expects help text (dev builds only). |
| O-08 | P3 | Week reveal | Good. Day pills say `LIFT` / `REST` at 10 pt. |
| O-09 | P2 | Trainer | Six photo avatars with busy backgrounds; names (`Side-Eye`, `Sweet Spot`) do not say what the voice is like until tapped. |

### Today

| ID | Sev | Problem |
|---|---|---|
| T-01 | P0 | See A-01 (chip cut) and A-02 (dock covers `+ Log fuel` and the weekly row). |
| T-02 | P1 | The same facts three times: `Full day` / `Full body` in the hero, `Full body` chip + `45m` in the Workout tile, `45m` badge on the photo. |
| T-03 | P1 | Header holds five things in 56 pt: `TODAY` pill, `Spark 0/7`, flame `0`, bell, avatar. Then a second row for the check-in pill. |
| T-04 | P2 | Both target tiles show an empty grey bar and a photo thumb; nothing says what the bar measures. |
| T-05 | P2 | `Today's Routine` cards show `3 sets` and `3×8–12` (same fact twice, second one in gym shorthand). |
| T-06 | P2 | `Fuel · 0 / 3200 kcal` repeats the Fuel tile; number has no thousands separator here but has one above. |

### Check-in, Rebuild, Plan chat

| ID | Sev | Screen | Problem |
|---|---|---|---|
| C-01 | P0 | Check-in result | Volt's lime ring is cut by the left screen edge. |
| C-02 | P1 | Check-in | Energy is five battery icons with no words. Body-part chips look disabled. |
| C-03 | P1 | Check-in result | `45 min → 45 min` shows a change that is not a change. `Keep original` (grey, left) and `Week preview →` (lime, right) are two link styles on one line. |
| C-04 | P1 | Rebuild | Hero grid `OLD` / `↓` with dots and ticks is not readable without a legend. Day rows are cut by the sticky CTA with no fade. |
| C-05 | P2 | Plan chat | `40 left` is not explained. Screen is 70% empty. |

### Workout

| ID | Sev | Screen | Problem |
|---|---|---|---|
| W-01 | P1 | Live | The big ring shows `01:30 REST` before the first set is logged, so the user thinks they should wait. |
| W-02 | P2 | Live | Progress dashes at the top are 3 pt tall and 28 pt wide; set pips `1 2 3` are 44 pt but look like a pager. |
| W-03 | P1 | Complete | `HOW HARD?` is ten empty boxes with `–` in the corner; no labels for easy / hard. `Done` floats mid-screen with 35% empty space below. |
| W-04 | P2 | Exercise detail | `—` under `KG`. Lime glow under the CTA. Photo hero with busy background behind the title. |

### Fuel

| ID | Sev | Screen | Problem |
|---|---|---|---|
| F-01 | P0 | Fuel | A-01 and A-02 (`No meals yet` row under the dock). |
| F-02 | P1 | Fuel | Water row `0 / 2.75 L` with `+250` (no unit) and 11 grey dots. |
| F-03 | P1 | Log meal | Two save buttons (`Save` top right, `Save meal` bottom). `30g` unit is a 9 pt subscript. |
| F-04 | P1 | Meal result | Title sits on a busy photo. `Fix` is an outlined button (unique style). `Guess` and `Heads up` chips do not say what they mean. |
| F-05 | P1 | History | A-07: `N/A` four times. A-02: `Meals` heading cut. Header style differs from Fuel. |

### Progress, Goal, Strength, Rank

| ID | Sev | Screen | Problem |
|---|---|---|---|
| P-01 | P1 | Progress | For a new user: `No photos yet`, `— kg`, `Calibrating`, and 45% black screen. The lime round button top right has no label. |
| P-02 | P1 | Compare | Empty screen with a CTA floating at 55% height. |
| P-03 | P1 | Goal | Milestone title cut: `Strength usually c…`. `Last 28 days` cards are cut by the sticky CTA. `Calibrating` again. |
| P-04 | P1 | Strength | Front / Back switch is white; every other switch is lime. All eight tiles show `—`. |
| P-05 | P1 | Tiers | Top card shows three identical gold badges with `III II I` and no words. All tiers are dimmed, so the list looks disabled. |
| P-06 | P2 | Muscle detail | Full-height sheet with one sentence at the top and one at the bottom. |
| P-07 | P2 | Rank | `Spark chip on Today` row: unclear what tapping does. |

### You, Paywall

| ID | Sev | Screen | Problem |
|---|---|---|---|
| Y-01 | P0 | You | A-02: `Plan` and `Location` rows under the dock. No title; the first card starts higher than every other tab. |
| Y-02 | P1 | You | `Locked · 0/8` wraps onto two lines beside an empty hexagon. `RANK 0 Unranked` reads as a bad score. |
| Y-03 | P2 | Details | `Private` is 12 pt grey above the tiles; `Not set` for pace. |
| X-01 | P1 | Paywall | Photo hero with busy background and a scrim. `Your week, adaptive.` does not say what the user gets. |
| X-02 | P2 | Paywall | `Restore` appears twice (top bar and footer). `Zero guilt` chip is unclear. Five feature tiles before the price. |

## 3. What already works (keep)

- Lime hero + dark tiles + white floating dock is recognisable and matches the website.
- Week reveal, live-workout stepper, paywall plan cards: clear, one job each.
- Onboarding quiz rows are large, one question per screen.
- Reduced-motion handling and the haptics vocabulary exist and are consistent.

## 4. Fixed in this ticket (proof screens)

| Screen | Findings closed |
|---|---|
| Today | A-01, T-02, T-04 (hero rebuilt on `Card` + `Tag`, one action row, two number tiles with a labelled bar), A-08 for the hero (athlete cutout), A-14 (staggered entrance, count-up, fill). A-02 is handled by `Screen dock`; T-03, T-05, T-06 stay for wave 2. |
| Welcome | O-01 (new Volt at 220 pt, display line, 56 pt CTA in the sticky zone). |
| Paywall hero | X-01 visual part (lime card + cutout, no photo or scrim). Copy change is proposed in the spec, not shipped. |
