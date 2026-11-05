# AMI-197 — Volt brand screens: splash formation, welcome, generating think, auth corner

**Wave 2** · parallel with AMI-195, AMI-196, AMI-191 · **Depends:** AMI-192, AMI-193, AMI-194; Stitch s01c, s02e, s11c, s14c approved · Arch `onboarding-v3-volt.md` §2, §4.3, §5

## Scope
1. **Splash (s01c):** play `volt-splash` once; on its last frame show `VoltHost` (center, `lg`, idle) at the same rect, unmount the clip one frame later (token-guarded, so a late `onFirstFrame` cannot re-show it). Route on end or 2.4 s timeout (existing). Reduced motion: poster.
2. **Welcome (s02e):** `volt-welcome` slot 350×300, bubble below with "Hi, I'm Volt. Your coach.", CTA `Let's go`, link `I have an account`. Drop the 3-step card, motto, social proof and rating (no invented metrics). Fixes the 317-line file.
3. **Generating (s11c):** `volt-think` slot, "Building your week", one goal-specific 2–3 word status from the real job (`generatingStatusLines` shortened in `content/onboarding-v3/brand.ts`), progress pill. Drop engine names, badges, `STEP n OF 4`.
4. **Auth (s14c):** Volt in the quiz spot with "Save your plan?", plan card from answers, Apple / Google buttons and legal line unchanged in behaviour.
5. Remove the last imports of `goal-*` clips and `GoalMotionCard` leftovers; tell AMI-193's script owner the clips can leave the render list.

## File ownership
`app/(onboarding)/{splash,welcome,generating,auth}.tsx` · `features/onboarding/components/{SplashSting,WelcomeHero,WelcomeFooter,WelcomeSteps,GeneratingWeek,GeneratingStatus,GeneratingShimmerBar,GoalMotionCard,AuthPlanCard}.tsx` · `features/onboarding/motion/**` · `src/content/onboarding-v3/brand.ts`.

## Acceptance criteria
1. Recordings (iOS sim + Android emulator) of cold start → welcome and of generating, captured headless (`xcrun simctl io booted recordVideo`, `adb shell screenrecord`) inside `infra/headless-e2e` runs; never the host mouse. Frame-step the splash hand-off: no visible jump of Volt between clip and live component.
2. Screenshots beside Stitch s01c, s02e, s11c, s14c in `docs/smoke/ami-197/`; reduced-motion set shows posters.
3. Auth still signs in on device (Google + dev auth), paywall unchanged.
4. Files ≤300 lines, no hex, `sx()` only.

## Path index
Arch v3 §4–§5; arch v2 §3–§4; `ui/motion/{MotionClip,use-clip-player,native-video}.ts(x)`, `features/onboarding/motion/{boot-sting,slot-fit,use-generating-progress}.ts`, `content/{onboarding,onboarding-motion,onboarding-checkout}.ts`.
