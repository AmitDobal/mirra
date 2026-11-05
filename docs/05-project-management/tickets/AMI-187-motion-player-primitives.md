# AMI-187 — MotionClip player (expo-video), reduced motion, haptics, FlowHeader primitive

**Wave 1** · parallel with AMI-185, AMI-186 · **Depends:** none · Arch §4.2, §5

## Why
Screens need one safe way to play HyperFrames clips in Expo Go 58, a shared reduced-motion rule, one haptics helper, and the persistent quiz header component that AMI-189 mounts in the layout.

## Scope
1. `npx expo install expo-video` in `apps/mobile` (must resolve `~58.0.x`). No config plugin in `app.json`. Record in the PR: `bundledNativeModules.json` line, `runtimeVersion` policy unchanged.
2. `apps/mobile/src/ui/motion/MotionClip.tsx` (+ `use-clip-player.ts`): props `{ source, poster, aspect, loop, playing?, onEnd?, style }`. Behaviour per §4.2: muted, `audioMixingMode = "mixWithOthers"`, no controls, `contentFit="cover"`, Android `surfaceType="textureView"`, poster on top until `onFirstFrameRender` then 150 ms fade, pause on blur/background, `requireOptionalNativeModule("ExpoVideo")` null → poster only, reduced motion → poster only and `onEnd` fires after 600 ms. `accessible={false}`.
3. `apps/mobile/src/ui/motion/use-reduced-motion.ts` (wraps Reanimated `useReducedMotion`) and `entrance.ts` (the §5 entrance preset: 8 pt rise, 240 ms, 30 ms stagger, max 6, off under reduced motion).
4. `apps/mobile/src/lib/haptics.ts`: `select()`, `step()`, `success()` per §5 (catch errors). Replace the direct call in `HoldToCommit.tsx` with `success()`.
5. `apps/mobile/src/features/onboarding/components/FlowHeader.tsx`: Stitch S05 chrome (40 pt back circle, centred `STEP n / N` pill, 6 pt track + lime fill), props `{ index, total, onBack }`, fill animated `withTiming` 320 ms, total changes animate. Not mounted yet (AMI-189 mounts it).
6. Dev preview route `app/dev/motion.tsx` (guarded like other dev screens) that plays a placeholder MP4 committed under `apps/mobile/assets/motion-dev/placeholder.mp4` (≤60 KB, from the style board) so this ticket does not wait for AMI-185.

## File ownership
`apps/mobile/package.json` + lockfile (expo-video only) · `apps/mobile/src/ui/motion/**` (new) · `apps/mobile/src/lib/haptics.ts` (new) · `features/onboarding/components/{FlowHeader.tsx (new), HoldToCommit.tsx (one line)}` · `app/dev/motion.tsx` (new) · `apps/mobile/assets/motion-dev/**` (new).

## Acceptance criteria
1. `npm run update:day-test` build opens in **Expo Go 58 on iOS and Android**; `/dev/motion` plays the placeholder looped with no black flash (poster covers until first frame), Spotify keeps playing (screen recording with music on, `docs/smoke/ami-187/`).
2. iOS Reduce Motion on / Android "Remove animations" on → poster only (screenshots).
3. Clip inside a radius-24 card clips correctly on Android (screenshot).
4. Leaving the screen pauses playback (log), no memory growth after 20 enter/leave cycles (Xcode or `adb shell dumpsys meminfo` note).
5. FlowHeader story on `/dev/motion` at index 3/8 → 4/12 animates; 390 pt + SE screenshots beside Stitch S05 header. Files ≤300 lines, tokens only, `sx()` only.

## Path index
`node_modules/expo/bundledNativeModules.json`, `apps/mobile/app.json`, `features/onboarding/components/{ProgressHeader,HoldToCommit}.tsx`, `ui/nav/transitions.ts`, `theme/tokens.ts`, Stitch `s05_body_stats/screen.png`.
