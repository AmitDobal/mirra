# Learnings: Symmetry ($160K/mo gym app) → Mirra

Source: Starter Story, "How I Built This $160K/Month Gym App" (Sep 2026), https://www.youtube.com/watch?v=OV09yPLf8BI
Founder: Mauro, Symmetry (symmetry.club). Gym tracker for Spain + Mexico. ~$160K MRR one year after launch.

## TL;DR

Symmetry did not win on features. It won on **deciding what to build with data**: analytics on every funnel step, quarterly OKRs, and A/B tests on the few screens that move activation and retention.

Mirra today has **zero product analytics in code** (PostHog is listed as "optional" in `03-engineering/stack.md`) and no experiment setup. That is the biggest gap, and it is cheap to fix before day-test turns into real users.

## What the video says (summary)

1. **Three build phases.** Build what we want (bad) → build what users ask for (mediocre) → build from problems + experiments (works).
2. **Most changes do nothing.** Theme toggles or a redesigned home screen barely move metrics. The paywall and a few "hot" screens move a lot. Find those screens and test them hard.
3. **Hot screens for a gym app:** exercise search and the end of onboarding. Two very different redesigns of the post-onboarding workouts screen moved nothing.
4. **One screen = +3% retention.** A "commit to working out" screen at the end of onboarding (user signs a pledge).
5. **Activation is the key metric.** For a gym app it is hard: the user has to actually train and log it. Move activation and retention follows.
6. **Metrics to watch:** downloads, activation, D7 / D30 retention, ARPU (decides how much you can pay for acquisition; varies a lot by country).
7. **Quarterly OKRs.** Ambitious when the app is young (+10% conversion in 90 days is easy early). Reviewed weekly or daily.
8. **Quant + qual.** Funnel analytics tell you *where* users drop. User interviews / Discord / Reddit tell you *why*.
9. **Experiment process:** problem first (is it real?) → hypotheses → expected metric lift → guardrail metrics → control vs variant → run 2+ weeks → decide. Inconclusive = stop investing in that area.
10. **Stack:** Claude + MCP into PostHog for analysis, PostHog for A/B tests, Superwall for paywall tests, Notion for docs, Slack.
11. **Growth:** UGC at scale (~80K videos, 500+ accounts, ~8B views in a year). Formats are tracked and split into sub-formats. Example winner: fake iPhone lock screen with a breakup notification above a "go to the gym" app notification. Creators get roughly half of revenue.
12. **Retention features users love:** per-muscle and per-exercise ranks, Strava-style feed, streaks you can't lose in front of friends, levels.
13. **Advice:** play long-term games with long-term people.

## What to add to Mirra

Ordered by impact vs effort. All integrations follow the ports + adapters rule (`03-engineering/integrations.md`).

### P0: Measure before building more

**1. `AnalyticsPort` + PostHog adapter**
- Port: `track(event, props)`, `identify(userId)`, `screen(name)`, `reset()`. Factory picks `posthog` or `noop` (dev / tests).
- No PII in props (already a rule in `stack.md`). No photos, no body stats values.
- Identify on Google sign-in; `reset()` on logout.

**2. Funnel events on every onboarding screen**
Mirra has 17 onboarding routes in `apps/mobile/app/(onboarding)/`. Track `onboarding_step_viewed` + `onboarding_step_completed` with `step` for each one: splash, welcome, goal, experience, physique, body-stats, target, equipment, schedule, lifestyle, diet, cuisine, trainer, mirror, generating, week-reveal, auth, paywall.
Extra events: `mirror_photo_taken` / `mirror_photo_skipped`, `plan_generated`, `auth_google_success`, `paywall_viewed`, `trial_started`, `paywall_soft_skipped`.
17 screens is a long funnel. Without this we have no idea which ones are killing conversion.

**3. Define Mirra activation (write it in `06-knowledge-base/decisions.md`)**
Proposal: **first workout logged OR first daily check-in completed within 48h of finishing onboarding.**
Core events: `workout_started`, `workout_completed`, `checkin_completed`, `day_skipped`, `week_rebuilt`, `meal_logged`, `progress_photo_added`.

**4. Rebuild-on-skip is the USP, so measure it**
Track `day_skipped` → `week_rebuilt` → next workout done (yes/no, within 3 days). If rebuilt users don't come back more than non-rebuilt users, the USP isn't working yet. This is the single most important number for Mirra's story.

### P1: First experiments

**5. Commitment screen at end of onboarding**
Add one screen after week-reveal and before auth: "I commit to my first week" with hold-to-sign or tap-to-sign. Ship as an A/B test (control = no screen). Symmetry got +3% retention from this. It also fits Mirra's accountability-coach positioning perfectly.
Needs a Stitch screen first (design SoT rule).

**6. Paywall experiments via RevenueCat**
We already use RevenueCat. Use RevenueCat Experiments (offerings A/B) instead of adding Superwall. Test: trial length, annual vs monthly default, `s13_paywall` vs `s13c_paywall_highlights` layouts. Guardrail: refund / trial cancel rate.

**7. `ExperimentPort` (feature flags)**
Port: `getVariant(key) → "control" | "a" | "b"`. PostHog feature flags adapter. Log `experiment_exposed` with key + variant so every result can be split.

**8. Exercise hub / swap as a hot screen**
Symmetry found exercise search moves activation and retention. Mirra equivalent: `s25_exercise_hub`, `s27_exercise_swap_add`, `s26_exercise_detail`. Track search queries, zero-result searches, swaps. Prioritize polish here over secondary tabs.

### P2: Process and retention

**9. Quarterly OKR doc** (`05-project-management/okrs.md`)
Example for the first 90 days after launch: onboarding completion X% → Y%, trial start rate, activation 48h, D7 retention, ARPU (US only for now). Review weekly in STATUS.

**10. Experiment log** (`05-project-management/experiments.md`)
One row per test: problem, evidence, hypothesis, expected lift, guardrail, variants, start/end, result, decision. Kill or keep. Inconclusive areas get marked "do not touch again".

**11. Qualitative loop**
5 user calls per month once real users exist, plus an in-app "why did you skip?" option on the skip flow (already a natural moment). Feed problems into the experiment log, not straight into tickets.

**12. Social / streak retention (later, after activation is measured)**
Mirra already shows streaks in a few places. Ideas worth testing later: per-muscle progress ranks, a friend streak, shareable week cards. Do not build a full social feed in v1.

**13. Claude + PostHog MCP**
Hook PostHog MCP into Claude so funnel questions ("where do users drop in onboarding this week?") are a prompt, not a dashboard hunt.

### Marketing notes (for `04-marketing/hooks.md`)

- UGC is the channel that scaled for Symmetry, not their existing YouTube audience and not influencers.
- Track every video by **format** and **sub-format**, double down on winners.
- Mirra-native format ideas: lock-screen notification style ("Mirra: you skipped Monday. I already fixed your week."), mirror-selfie before → Week reveal in 60s.
- ARPU decides what we can pay creators. Calculate it per country once we have data.

## What not to copy

- Superwall: RevenueCat already covers paywall testing for us. One less vendor.
- Paying creators ~50% of revenue: only makes sense with proven ARPU and retention. Not now.
- Spanish / LATAM localization: interesting signal (localized niche in a saturated category), but Mirra is US-first. Revisit after US data.

## Suggested tickets

| # | Ticket | Area |
| --- | --- | --- |
| 1 | AnalyticsPort + PostHog + noop adapters | mobile, packages/contracts |
| 2 | Onboarding funnel events (all 17 steps) | mobile |
| 3 | Core loop events + activation definition | mobile, api, decisions.md |
| 4 | Rebuild-on-skip outcome tracking | mobile, api |
| 5 | ExperimentPort + PostHog flags | mobile |
| 6 | Commitment screen (Stitch first) behind A/B | design, mobile |
| 7 | RevenueCat paywall experiment | mobile, RC dashboard |
| 8 | okrs.md + experiments.md templates | docs |
