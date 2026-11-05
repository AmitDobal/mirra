# S11b — Generating your week with motion

Project `16036285274438790381` · prompt `stitch/prompts/s11b_generating_motion.md` · Stitch screen `512ac716cccc49109750394a6a76a534` (MOBILE, 390pt wide).

Purpose: wait screen while the plan builds. 350×350 `generating-blueprint` ambient loop; status line, progress, day chips and equipment/duration chips are in-app and come from answers (Lose fat sample: `Setting your deficit…`). Replaces S11's fake telemetry (BPM, VO2, kcal). Arch: `docs/03-engineering/onboarding-v2-motion.md` §2.3, §3. Build: AMI-190.

## Passes
1. Generate: pass. No telemetry, no buttons; M/W/F/S lift days with lavender borders.

## Deviations
- None beyond the shared note: `code.html` carries the full Kinetic Tailwind theme (unused tokens).

Files: `screen.png`, `code.html`, `stitch.json`.
