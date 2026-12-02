# AMI-194 — Flow engine v3: split steps, sections, give-back rows, header v3, quiz shell, copy

**Wave 1** · parallel with AMI-192, AMI-193 · **Depends:** none · Arch `onboarding-v3-volt.md` §1, §2, §3, §4.4

## Why
v3 asks one question per screen (S05 alone becomes four screens), adds give-back screens that must not count as steps, and needs a header that shows the true count in three sections. All of that is table data, not per-screen code.

## Scope
1. `features/onboarding/flow/`: new ids (`sex age height weight pace focus session cycle avoid`), `body-stats` removed, rows gain `section` and `kind`, reflect rows `R0..R5` with `when` rules (arch §1.1), `pace.when` adds `minAge: 18`, `owns` moved with fields, order per §1.1, `FLOW_VERSION = "onb-v3"`. `resolveQuiz` counts questions only; new `sectionsOf(answers)`; reflect → `router.replace(next)` (Back skips give-backs). Old route `body-stats` redirects to `sex`.
2. `use-auto-advance.ts`: pick → `haptics.select()` → `volt.react("cheer", flavor)` → next after 350 ms; ignores double taps; cancels on blur; disabled when a screen reader is on (shows `Next`). Volt call goes through a tiny `VoltPort` (`{ react, lookAt }`) with a no-op default, so this ticket does not import AMI-192 files; AMI-195 binds the real store.
3. `FlowHeader` v3 + `flow-header-model.ts`: three proportional segments, per-section fill, `n/N`, section caps, a11y label "Question n of N, <Section>" (Stitch s03c).
4. Shared quiz primitives in `features/onboarding/v3/`: `QuizScreen.tsx` (Volt spacer 48 pt + `QuizBubble` as first a11y header, content, optional footer), `QuizBubble.tsx`, `AnswerTile.tsx` + `AnswerGrid.tsx` (radio / checkbox roles, selected style from Stitch s03c), `AnswerRow.tsx`, `ChipGroup.tsx`, `ReflectScreen.tsx` (center layout, 2.4 s auto, tap skip, live region, screen-reader waits for tap), `reflect/registry.ts` mapping `R0..R5` to renderer files (stubs here; AMI-195 owns `rhythm burn target look`, AMI-196 owns `week fuel`).
5. Route stubs so the whole flow is walkable now: `app/(onboarding)/{sex,age,height,weight,pace,focus,session,cycle,avoid}.tsx` and `reflect/[id].tsx`, each rendering `QuizScreen` with its v3 bubble and a `Next`; register in `_layout.tsx` and `funnel-steps.ts`.
6. Copy: `src/content/onboarding-v3/{brand,you,training,plan,reflect,index}.ts` with every string from arch §2, §3, §6. `copy-budget.test.ts` enforces the word rule (≤15; option labels ≤2 words) for every screen key.
7. Tests: three example users from §1.1 (totals 20 / 18 / 14), every new `when`, reflect rows never counted, max 4 questions between give-backs on all 5 goals × 3 sexes × minor/adult, Back-skips-reflect, minors never see `pace`.

## File ownership
`features/onboarding/flow/**` · `features/onboarding/components/{FlowHeader.tsx, flow-header-model.ts(+test)}` · `features/onboarding/quiz-v2-model.ts` (header fn only) · `features/onboarding/v3/**` (new) · `features/onboarding/{store.ts, types.ts, map-body.ts, funnel-steps.ts}` · `app/(onboarding)/_layout.tsx` (wave 1) · new route stubs listed in 5 · `src/content/onboarding-v3/**` (new; wave-2 tickets then own their section file).

## Acceptance criteria
1. `npm run typecheck`, mobile tests and the new copy-budget test pass.
2. Headless walk-throughs via `infra/headless-e2e` (`npm run e2e:ios` idb, `npm run e2e:android` Maestro; never the host mouse) for lose_fat/female/29, performance/male/1–2 yrs, consistent/prefer_not/16: screenshots of every header in `docs/smoke/ami-194/` show the right `n/N` and section fill; give-backs appear where §1.1 says and Back skips them.
3. `PUT /v1/onboarding` body carries `flowVersion: "onb-v3"`; an old API still returns 200.
4. Files ≤300 lines, no hex, `sx()` only.

## Path index
Arch v3 §1–§4; arch v2 §2; `features/onboarding/flow/*`, `quiz-v2-model.ts`, `components/{FlowHeader,OnboardingShell,QuizEnter,SelectRow,ChoiceCardRow}.tsx`, `content/{onboarding,onboarding-flow}.ts`, `ui/nav/transitions.ts`.
