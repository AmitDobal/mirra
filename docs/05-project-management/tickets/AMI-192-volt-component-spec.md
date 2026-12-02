# AMI-192 — Volt: shared spec + in-app `<Volt>` (Reanimated + SVG) + host

**Wave 1** · parallel with AMI-193, AMI-194 · **Depends:** Stitch s03c / s05r approved (Volt look) · Arch `onboarding-v3-volt.md` §4

## Why
Volt is the coach character that asks every onboarding question and reacts to answers within one frame. Video cannot react to taps, so the interactive Volt is code. One spec file keeps it pixel-identical to the HyperFrames clips (AMI-193).

## Scope
1. **First commit, pushed early:** `apps/mobile/src/features/volt/volt-spec.ts` exactly as arch §4.1 (data only, no imports, erasable TS only, token names not hex). AMI-193 imports it.
2. `volt-machine.ts` (pure): states `idle | cheer | think | celebrate | nudge`, priority rule, one-shot → `idle`, recipes (durations, targets) per state and goal flavor, all clamped to `limits` (squash ≤6 %, scale ≤1.04). Seeded blink schedule (`seed`). Token guard helper: `isCurrent(token)`.
3. `Volt.tsx`: one `Svg` (viewBox 100×128, ≤10 nodes): shadow, body, two eyes (capsule ↔ `^` arc morph via `eyeScaleY` + arc path opacity), three think dots, nudge arrow, two celebrate rings (`strokeDashoffset`). Props `state`, `size: "sm" | "md" | "lg"`, `look?`, `flavor?`. ≤8 shared values, animated props only, no per-frame JS.
4. `volt-store.ts` (zustand): `{ state, flavor, look, slot: "quiz" | "center" | "hidden", token }` + actions `react(state, flavor?)`, `lookAt(pt)`, `setSlot`.
5. `VoltHost.tsx`: the single persistent Volt, absolutely positioned per slot (arch §4.3), 320 ms move between slots, pauses idle when the app is backgrounded. Export only; AMI-195 mounts it in `_layout.tsx`.
6. `use-volt-scene.ts`: `useVoltScene({ slot, state?, nudge?: { answered: boolean } })` sets slot/state on focus, runs the 6 s nudge once per screen, cancels timers on blur.
7. Reduced motion: static pose per state (arch §4.2). Haptics: `select()` is fired by callers; Volt fires `success()` on `celebrate` only.
8. Dev preview: `src/ui/motion/dev/VoltPreview.tsx` (all states × sizes × reduced motion), linked from the existing motion dev screen.
9. Tests (`node --test`): machine transitions and priority, stale-token drop, limits clamp, blink schedule deterministic per seed, every spec colour name exists in `theme/tokens`.

## File ownership
`apps/mobile/src/features/volt/**` (new) · `apps/mobile/src/ui/motion/dev/VoltPreview.tsx` (new) + one link line in `MotionPreviewScreen.tsx`.

## Acceptance criteria
1. Headless only (never the host mouse): `npm run e2e:ios` (idb) and `npm run e2e:android` (Maestro) from `infra/headless-e2e` open the dev preview and save screenshots of all 5 states at md and lg plus reduced motion (the preview's own reduced-motion override switch, tapped in-device) into `docs/smoke/ami-192/`, beside Stitch s03c and s05r.
2. Android `adb shell dumpsys gfxinfo host.exp.exponent` during 30 s of idle + 10 cheers: janky frames <5 %.
3. Stale-callback test: firing `cheer` then `think` within 50 ms ends in `think` (unit test + recording).
4. Files ≤300 lines (target <150), no hex, `sx()`/StyleSheet only, typecheck + tests pass. No new dependencies.

## Path index
Arch §4; research `docs/01-research/onboarding-character-motion.md` §4–§5; `ui/motion/{use-reduced-motion,motion-model}.ts`; `lib/haptics.ts`; `features/onboarding/components/FlowHeader.tsx` (Reanimated pattern); `theme/tokens.ts`.
