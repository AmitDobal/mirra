# S01b — Splash: logo sting end frame

Project `16036285274438790381` · prompt `stitch/prompts/s01b_splash_sting.md` · Stitch screen `464c55b7c97d41bd94075df30147b702` (MOBILE, 390pt wide).

Purpose: cold-start splash. The 1.8 s HyperFrames clip `splash-sting` plays once and ends on this frame. Arch: `docs/03-engineering/onboarding-v2-motion.md` §3, §4.3. Build: AMI-190; clip: AMI-185.

## Passes
1. Generate: pass. Centred 240×240 dashed slot, `Mirra` wordmark 48/52, 24×4 lime bar. Nothing else on screen.

## Deviations
- The `MOTION · splash-sting` build label sits at the top of the slot, not dead centre, so it does not collide with the wordmark. Label is not shipped.
- `code.html` carries the full Kinetic Tailwind theme (unused tertiary/error tokens); only the listed tokens render.

Files: `screen.png`, `code.html`, `stitch.json`.
