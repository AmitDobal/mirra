# AMI-190 — Brand motion moments: splash sting, welcome hero, generating sequence

**Wave 2** · parallel with AMI-188, AMI-189 · **Depends:** AMI-185 (clips), AMI-186 (goal copy), AMI-187 (MotionClip); Stitch S01b, S02d, S11b approved · Arch §3, §4

## Why
First impression and the wait while the AI builds the week are the two moments people judge "classy" on. Both carry no user numbers, so they use HyperFrames loops.

## Scope
1. **S01b splash** (`splash.tsx`): `MotionClip splash-sting` once; route to welcome on `onEnd` or 2.4 s timeout; reduced motion = poster 600 ms. Hold last frame = Stitch S01b. Replace the Moti fade.
2. **S02d welcome** (`welcome.tsx`, now 317 lines): split into `features/onboarding/components/Welcome{Hero,Steps,Footer}.tsx` first (≤250 each), then put `welcome-hero` in the motion slot per Stitch S02d. Copy unchanged unless S02d says so.
3. **S11b generating** (`generating.tsx` + `Generating*.tsx`): `generating-blueprint` loop in the hero slot; status lines from `content/onboarding-flow.ts` per goal; equipment badge from the user's equipment (replace fixed "BARBELL + DUMBBELL"); drop "VO2 RECOVERY" badge if S11b drops it. Real job state still drives progress; navigation logic untouched.
4. Pause clips on blur; one player per screen.

## File ownership
`app/(onboarding)/{splash,welcome,generating}.tsx` · `features/onboarding/components/{Welcome*.tsx (new), Generating*.tsx}` · `src/content/onboarding-motion.ts` (new; any S01b/S02d/S11b strings not already in `onboarding-flow.ts`). Do not edit `content/onboarding.ts` (AMI-189 owns it this wave).

## Acceptance criteria
1. Recordings `docs/smoke/ami-190/` (Expo Go iOS + Android): cold start → splash sting → welcome loop; full generating run with the API (≥8 s) and offline fallback; no black frame, no audio session grab (music keeps playing).
2. Screenshots at 390, SE, Android beside Stitch S01b, S02d, S11b; reduced-motion screenshots show posters.
3. Lose_fat vs performance runs show different status lines and the right equipment badge.
4. `welcome.tsx` ≤150 lines after the split; all files ≤300; no hex; `sx()`/StyleSheet only; typecheck + tests pass.

## Path index
`app/(onboarding)/{splash,welcome,generating}.tsx`, `features/onboarding/components/Generating*.tsx`, `assets/stitch/index.ts`, `ui/motion/**`, `src/motion/clips.generated.ts`, Stitch S01, S02 v2, S11 + new S01b/S02d/S11b.
