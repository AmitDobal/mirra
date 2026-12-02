# AMI-196 — Onboarding v3 screens B: TRAINING + PLAN sections + give-backs R4–R5

**Wave 2** · parallel with AMI-195, AMI-197, AMI-191 · **Depends:** AMI-192, AMI-194; Stitch s06i–s10c approved · Arch `onboarding-v3-volt.md` §2, §3

## Scope
1. Screens to Stitch: `strength-baseline` (s06i, one lift at a time: chips switch lift, weight/reps steppers, `Not sure`), `equipment` (s07c, 8 icon tiles), `schedule` = days (s08c, prefilled circles + count pill), `session` (s08d, ring tiles, auto), `lifestyle` (s09d, chips append phrases to `lifestyleNotes` + optional text), `cycle` (s09e, female only, auto), `diet` (s09f, `Anything` = `no_preference`), `avoid` (s09g, chips append to `foodsToAvoid`, `Other` opens text, `Nothing` clears), `cuisine` (s09h, 10 icon tiles, `Other` text), `trainer` (s09i, 6 persona cards + sample-line strip; Volt bubble "How should I talk to you?"), `mirror` (s10c, existing capture/upload logic kept, copy cut).
2. Give-backs: `reflect/{week,fuel}.tsx` (s08r, s09r) incl. fallbacks.
3. Chip → string rules in a pure `chip-notes.ts` (+ test): toggling a chip adds or removes exactly its phrase; typed text is never overwritten.

## File ownership
`app/(onboarding)/{strength-baseline,equipment,schedule,session,lifestyle,cycle,diet,avoid,cuisine,trainer,mirror}.tsx` · `features/onboarding/v3/reflect/{week,fuel}.tsx` · new `features/onboarding/v3/plan/**` and `features/onboarding/v3/training/**` (incl. `chip-notes.ts`) · `src/content/onboarding-v3/{training,plan}.ts` · `e2e/maestro/onboarding-v3-plan.yaml` (new).

## Acceptance criteria
1. Screenshots `docs/smoke/ami-196/` (390, SE, Android) beside each Stitch `screen.png`, captured headless inside `infra/headless-e2e` runs (idb / Maestro / `adb exec-out screencap`). Never the host mouse.
2. Maestro flow `onboarding-v3-plan.yaml` covers performance/male/1–2 yrs (baseline shown, no cycle) and lose_fat/female (cycle shown): session and cycle auto-advance; R4 shows `days × min`; R5 echoes diet + avoid; submitted body (dev log) has the appended notes and `foodsToAvoid`.
3. Mirror upload still works on device (existing AMI smoke steps).
4. Files ≤300 lines, no hex, `sx()` only; tests pass.

## Path index
Arch v3 §2–§3; `features/onboarding/components/{BaselineLiftRow,CycleToggleCard}.tsx`, `features/trainer/**` (`PersonaGrid`, `VoicePreviewBar`), `content/{trainer-personas,cuisines}.ts`, `app/(onboarding)/mirror.tsx` (upload flow), `services/**`.
