# AMI-191 — Reveal motion: week reveal, S43 per-goal timeline + chart draw, commit success, tier-up sweep

**Wave 3** · **Depends:** AMI-186, AMI-187, AMI-189 merged (layout/header); AMI-185 (`tier-sweep`); Stitch S43b approved · Arch §2.3, §3

## Why
The end of onboarding is the hot screen (Symmetry: +3 % retention from the commit step). It must show the user's own plan and goal, adapt to goals without a weight target, and land the commit with a satisfying beat.

## Scope
1. **S12 week reveal** (`week-reveal.tsx`, `WeekReveal*.tsx`): per-goal sub from `content/onboarding-flow.ts`; staggered reveal (day strip 40 ms steps, cards rise 12 pt, 280 ms) + `success()` haptic once on arrival; `mixed` imagery for `prefer_not`.
2. **S43 per goal** (`TimelineScreen*.tsx`, `timeline-view.ts`): `eta`/`horizon` unchanged layout; recomp → S43b hold variant; performance → S43b strength milestones; consistent → S43b habit milestones + week-dots strip (no chart). Commit line per goal.
3. **Chart draw-on** (`features/goal/chart/GoalChart.tsx` animated wrapper, new `AnimatedGoalChart.tsx`): wedge opacity 0→16 %, expected line `strokeDashoffset` 900 ms, goal dot pops last; milestone rows stagger. Reduced motion = final state. Static variants (S44/S45/S46) keep the plain `GoalChart`.
4. **Commit success** (`HoldToCommit.tsx` + new `CommitSuccess.tsx`): lime ring draw 360 ms + check, then continue; haptic stays.
5. **Tier-up** (`features/workout/TierUpList.tsx`, hero slot in `CompleteScreen.tsx`): `tier-sweep` clip behind the existing hex badge, badge scale 0.9→1 with `success()`; badge colours from tier tokens in-app.

## File ownership
`app/(onboarding)/week-reveal.tsx` · `features/onboarding/components/{WeekReveal*.tsx, TimelineScreen*.tsx, HoldToCommit.tsx, CommitSuccess.tsx (new), TimelineMilestonesOnly.tsx (new), WeekDotsStrip.tsx (new)}` · `features/onboarding/timeline-view.ts` (+ test) · `features/goal/chart/AnimatedGoalChart.tsx` (new) · `features/workout/{TierUpList.tsx, CompleteScreen.tsx (slot only), TierUpHero.tsx (new)}` · `src/content/goal.ts` (S43b strings).

## Acceptance criteria
1. Screenshots `docs/smoke/ami-191/` (390, SE, Android) beside Stitch S12, S43, S43b (three variants), S38.
2. Recordings: lose_fat run end-to-end (week reveal stagger → timeline draw → hold → success → auth); consistent run shows habit layout with no weight chart; tier-up after a seeded PR.
3. `timeline-view.test.ts` covers mode selection for all five goals and the commit line per goal.
4. Reduced motion: final states, no draw-on, posters only.
5. Files ≤300 lines, no hex, `sx()` only; typecheck + tests pass.

## Path index
`docs/03-engineering/goal-timeline.md` §1/§3/§7, `features/onboarding/{timeline-view.ts, components/TimelineScreen*.tsx, components/HoldToCommit.tsx}`, `features/goal/chart/**`, AMI-162 tier primitives, Stitch S12, S43, S38 + new S43b.
