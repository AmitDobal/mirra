# S06c — Strength baseline (Get stronger only)

Project `16036285274438790381` · prompt `stitch/prompts/s06c_strength_baseline.md` · Stitch screen `d20f8c7ef1154f6f8daba79e9e1c477d` (MOBILE, 390pt wide).

Purpose: optional quiz step shown only for goal Get stronger with experience not New; replaces the target step. Recent sets set starting loads; they never create a tier. Arch: `docs/03-engineering/onboarding-v2-motion.md` §2.2, §2.7. Build: AMI-189.

## Passes
1. Generate (`de850ee1fbf9458fb885af607ce542d2`): layout and copy correct, but the WEIGHT values wrapped onto two lines (`80` / `kg`).
2. Edit: values on one line (`80 kg`, `100 kg`, smaller inline unit, 36pt stepper buttons). Pass.

## Deviations
- Weight stepper buttons are 36pt (prompt 40pt) so `100 kg` fits the half-width stepper; reps steppers keep 40pt. Build may use a compact stepper for both.
- `100 kg` sits close to the `+` button; build should keep at least 8pt gap.

Files: `screen.png`, `code.html`, `stitch.json`.
