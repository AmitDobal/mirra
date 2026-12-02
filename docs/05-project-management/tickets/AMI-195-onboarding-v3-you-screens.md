# AMI-195 — Onboarding v3 screens A: YOU section + give-backs R0–R3 + Volt mount

**Wave 2** · parallel with AMI-196, AMI-197, AMI-191 · **Depends:** AMI-192, AMI-194; Stitch s03c–s06s approved · Arch `onboarding-v3-volt.md` §2, §3, §4.3

## Scope
1. Mount `<VoltHost />` in `app/(onboarding)/_layout.tsx` (one line, after `QuizHeader`) and bind AMI-194's `VoltPort` to the AMI-192 store.
2. Screens to Stitch: `goal` (s03c, 5 tiles, goal flavors, drops `GoalMotionCard`), `experience` (s04c, signal-bar rows, eyes sleepy → focused), `sex` (s05c, nod only), `age` (s05d, `AgeWheel`, eyes track value), `height` (s05e, `HeightRuler` + ft/cm), `weight` (s05f, `WeightRuler` + lb/kg), `target` (s06e; down / up / hold variants; delta pill), `pace` (s06f, 2 tiles with engine ETAs), `physique` (s06g, photo tiles by `physiqueOrder`, mixed imagery for prefer_not), `focus` (s06h, tappable `AnatomyFigure` + chips, max 3).
3. Give-backs: `reflect/{rhythm,burn,target,look}.tsx` (s05r, s05s, s06r, s06s) with the data sources in arch §3 and every fallback variant.
4. Auto-advance on goal, experience, sex, pace, physique. Volt `lookAt` on ruler/wheel moves (throttled to value changes, UI thread).
5. Delete `body-stats.tsx` UI (redirect stays from AMI-194), `GoalMotionCard` import from goal.

## File ownership
`app/(onboarding)/{goal,experience,sex,age,height,weight,target,pace,physique,focus}.tsx` · `app/(onboarding)/_layout.tsx` (VoltHost line only) · `features/onboarding/v3/reflect/{rhythm,burn,target,look}.tsx` · new `features/onboarding/v3/you/**` (`AgeWheel`, `HeightRuler`, `WeightRuler`, `PaceTiles`, `PhysiqueTiles`, `FocusPicker`) · `src/content/onboarding-v3/you.ts`.

## Acceptance criteria
1. Screenshots `docs/smoke/ami-195/` at 390×844, iPhone SE and Android, each beside its Stitch `screen.png`, captured headless (`xcrun simctl io booted screenshot`, `adb exec-out screencap`) inside the `infra/headless-e2e` runs. Never the host mouse.
2. Maestro flow `e2e/maestro/onboarding-v3-you.yaml` (new, owned here) taps through YOU for lose_fat/female/29 and recomp/male/40: auto screens advance without a Continue tap, R0–R3 show the expected numbers (asserted text), Back from `target` lands on `weight` (R1 skipped).
3. VoiceOver/TalkBack: the bubble is the first focus on every screen (accessibility hierarchy dump in the smoke folder).
4. Reduced motion: static Volt, posters, screens still advance. Files ≤300 lines, no hex, `sx()` only.

## Path index
Arch v3 §2–§4; `features/onboarding/{goal-preview,use-goal-preview,height-input,imagery}.ts`, `flow/{variants,flow-defaults}.ts`, `components/{TargetWeightCard,TargetPaceCards,FocusAreaPicker}.tsx`, `features/anatomy/**`, `packages/contracts/src/goal-engine/rates.ts` (`bmr`).
