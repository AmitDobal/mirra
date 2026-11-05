# S02d — Welcome with motion hero

Project `16036285274438790381` · prompt `stitch/prompts/s02d_welcome_motion.md` · Stitch screen `d0096b25607a4044adea137ba43bd558` (MOBILE, 390pt wide).

Purpose: welcome hook after splash. S02 v2 copy; the static collage and the `DYNAMIC ENGINE` / `v2.4 Auto-sync` header are replaced by the 350×280 `welcome-hero` loop slot. Arch: `docs/03-engineering/onboarding-v2-motion.md` §3. Build: AMI-190.

## Passes
1. Generate (`267b83c3c98b406e96ee92913ffa0045`): copy and layout correct, but DESKTOP canvas (2560 wide).
2. Edit: MOBILE 390pt frame. Pass.

## Deviations
- Ghost button `I already have an account` uses `#8e8e8e` in `code.html`; build uses on-surface-variant.
- Slot label renders in a monospace face and uppercases the clip id (`WELCOME-HERO`). Build note only, not shipped.
- `Continue` sits directly under the social-proof row instead of pinned 16pt above the home indicator; build keeps the footer sticky.

Files: `screen.png`, `code.html`, `stitch.json`.
