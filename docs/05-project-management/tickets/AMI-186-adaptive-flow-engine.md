# AMI-186 — Adaptive onboarding flow engine: flow table, defaults, contracts, store

**Wave 1** · parallel with AMI-185, AMI-187 · **Depends:** none · Arch §1, §2

## Why
Today every quiz route hardcodes its next route and `step={n}/12`, and every user sees the same steps. The user wants the flow to follow the goal (fat loss path, strength path) and the sex they pick. One typed table, no if-else sprawl.

## Scope
1. `apps/mobile/src/features/onboarding/flow/`:
   - `flow-ctx.ts`: `FlowCtx`, `ageBand(age)`, `ctxFromAnswers(answers)`.
   - `flow-table.ts`: the §2.2 table (`{ id, when?, variant?, required }`) incl. new `strength-baseline` row.
   - `resolve-flow.ts`: `matches(when, ctx)`, `resolveQuiz(answers) → { steps, indexOf(id), next(id), total }`, `variantFor(id, ctx)`.
   - `flow-defaults.ts`: the §2.3/§2.5 defaults table + `applyDefaults(answers, touched)`.
   - `normalize.ts`: `normalizeForSubmit` per §2.6.
   - `variants.ts`: physique order/labels per sex, focus-area order per sex, imagery mode (`female | male | mixed`).
   - `use-flow-step.ts`: `useFlowStep(id) → { index, total, next(), variant, ctx }` (`next()` = `router.push` to the resolved next route; after the last quiz step → `generating`).
   - Tests (`node:test`): ≥20 cases covering the three §2.2 example users, every `when` key, re-total on goal change, defaults never overwrite touched fields, normalize rules (hidden target → nulls, hold → `pace: null`, minor never aggressive, `cycleAware` only female).
2. Contracts `packages/contracts/src/onboarding.ts`: §2.7 optional fields (`focusAreas`, `cycleAware`, `strengthBaseline`, `flowVersion`) + `FOCUS_AREA_IDS`, `STRENGTH_BASELINE_LIFTS`; verify lift ids against the exercise library and map if they differ. Export from `index.ts` (append-only).
3. Store/types: `focusAreas`, `cycleAware`, `strengthBaseline`, `touched`; setters mark `touched`; `setGoal/setExperience/setSex/setAge` call `applyDefaults`. `map-body.ts` sends the new fields + `flowVersion: "onb-v2"` through `normalizeForSubmit`.
4. Imagery: `imagery.ts` reads the mode from `variants.ts`; `prefer_not` → `mixed` (S11/S12 cards alternate F/M/F; single-hero slots get the `heroFallback` field the screens fill later).
5. Route wiring only: every quiz route replaces `router.push("/(onboarding)/<x>")` with `flow.next()` and `step/total` with `flow.index/flow.total`. Add `app/(onboarding)/strength-baseline.tsx` as a stub that renders the existing shell + Continue (real UI in AMI-189) and register it in `funnel-steps.ts`. Do not restyle screens.
6. Copy: `src/content/onboarding-flow.ts` with every §2.3–§2.5 string (S06 titles, S11 status lines, S12 subs, mirror lines, S43 commit lines, physique labels per sex, focus labels, cycle toggle).

## File ownership
`apps/mobile/src/features/onboarding/flow/**` (new) · `features/onboarding/{store.ts,types.ts,map-body.ts,imagery.ts,funnel-steps.ts}` · `app/(onboarding)/{goal,experience,body-stats,target,physique,equipment,schedule,lifestyle,diet,cuisine,trainer,mirror}.tsx` (nav lines only) · `app/(onboarding)/strength-baseline.tsx` (new stub) · `src/content/onboarding-flow.ts` (new) · `packages/contracts/src/onboarding.ts`, `packages/contracts/src/index.ts` (append).

## Acceptance criteria
1. Tests pass; `npm run typecheck` (root) passes; mobile test count rises.
2. Expo Go walk-throughs (screen recordings in `docs/smoke/ami-186/`): lose_fat/female/29 sees 12 steps incl. target; performance/male/y1_2 sees baseline stub instead of target; consistent/prefer_not/16 sees 9 steps (no target, physique, mirror). Header shows the right `n / N` on each.
3. `PUT /v1/onboarding` body (dev log) for each run matches the normalize rules; an old API (fields ignored) still returns 200.
4. Changing the goal on "Edit answers" re-routes correctly; no screen visual changes vs main besides step numbers.

## Path index
`features/onboarding/{store,types,map-body,imagery,funnel-steps,index}.ts`, `features/onboarding/timeline-view.test.ts` (screen-order test), `content/onboarding.ts`, `packages/contracts/src/{onboarding,exercise-library}.ts`, `ui/nav/transitions.ts`.
