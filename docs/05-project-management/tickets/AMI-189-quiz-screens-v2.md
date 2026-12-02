# AMI-189 — Quiz screens v2: persistent header, goal motion, target variants, strength baseline, physique + focus, cycle toggle

**Wave 2** · parallel with AMI-188, AMI-190 · **Depends:** AMI-185 (goal clips), AMI-186, AMI-187; Stitch S03b, S06b, S06c, S06d, S09c approved · Arch §2, §3, §5

## Why
This is where the user feels the adaptation: the goal they tap animates, the target screen speaks their direction, strength users get a lift baseline, women and men see a physique list made for them.

## Scope
1. **Layout:** mount `FlowHeader` in `app/(onboarding)/_layout.tsx` above the `Stack`, visible only on quiz routes (`useSegments` + `resolveQuiz`). Remove `ProgressHeader` from quiz screens; `OnboardingShell` gets `topInset` prop. Native slide unchanged.
2. **S03b goal** (`goal.tsx`): motion card (`MotionClip`, one player, poster swap on select per §3) above the options; option rows get hints from Stitch S03b; label "Get stronger"; `select()` haptic on tap, `step()` on Continue; entrance preset.
3. **S06b target** (`target.tsx` + `components/Target*.tsx`): variant `down | up | hold` from `useFlowStep`; stepper range/default per §2.3; `hold` hides pace cards; minors keep steady only. Imagery per mode (`mixed` → abstract poster `goal-recomp` frame per Stitch S06b neutral note).
4. **S06c strength baseline** (`strength-baseline.tsx` + `components/BaselineLiftRow.tsx`): up to 4 lift rows (weight stepper in user units + reps chips 1–12+), "Not sure yet" ghost = skip (`strengthBaseline: null`).
5. **S06d physique + focus** (`physique.tsx` + `components/FocusAreaPicker.tsx`): physique rows ordered/labelled per sex + goal; focus chips (max 3) in per-sex order with a small `AnatomyFigure` preview highlighting selected groups (non-interactive).
6. **S09c lifestyle** (`lifestyle.tsx`): female-only cycle toggle card under the text box; per-goal placeholder.
7. Schedule shows the flow defaults (no layout change; `midlife` selects the 48h note). Mirror copy per goal.
8. Entrance preset + `select()` haptics on experience, equipment, schedule day toggles, diet, cuisine (one-line edits).

## File ownership
`app/(onboarding)/{_layout,goal,target,strength-baseline,physique,lifestyle,schedule,mirror,experience,equipment,diet,cuisine}.tsx` · `features/onboarding/components/{OnboardingShell.tsx, SelectRow.tsx, TargetPaceCards.tsx, Target*.tsx (new), BaselineLiftRow.tsx (new), FocusAreaPicker.tsx (new), GoalMotionCard.tsx (new), CycleToggleCard.tsx (new)}` · `src/content/onboarding.ts` (S03 hints, label rename). Delete `ProgressHeader.tsx` once unused.

## Acceptance criteria
1. Screenshots `docs/smoke/ami-189/` at 390×844, SE, Android next to Stitch: S03b (each goal selected, 5 shots), S06b down/up/hold, S06c, S06d female + male, S09c female + male. No element Stitch lacks.
2. Screen recording: tapping goals swaps the clip with no black frame; header bar animates and re-totals when the goal changes (lose_fat 12 → consistent 10 with an adult).
3. Reduced motion on: posters only, no entrance animation.
4. `PUT /v1/onboarding` body carries `focusAreas`, `strengthBaseline`, `cycleAware` per normalize rules.
5. Files ≤300 lines, no hex, `sx()` only; `npm run typecheck -w @mirra/mobile` and mobile tests pass.

## Path index
`features/onboarding/flow/**` (AMI-186), `ui/motion/**` + `features/onboarding/components/FlowHeader.tsx` (AMI-187), `src/motion/clips.generated.ts` (AMI-185), `features/anatomy/AnatomyFigure.tsx`, Stitch S03/S05/S06 + new S03b/S06b/S06c/S06d/S09c, prompts in `stitch/prompts/`.
