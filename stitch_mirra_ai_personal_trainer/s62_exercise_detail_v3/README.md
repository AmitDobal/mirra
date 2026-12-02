# S62 — Exercise detail v3 (photo, numbers, body)

Project `16036285274438790381` · prompt `stitch/prompts/s62_exercise_detail_v3.md` · Stitch screen `93572517b41e4534951a43d42c85fb22` (MOBILE, 390 x 1090 pt) · build ticket AMI-208 · spec §4.10.

Purpose: Exercise detail: name on the photo, prescription as four big numbers, anatomy with % legend, tier as one bar, steps as three short cards, one Start CTA.

## Passes
1. Generate (`93572517b41e4534951a43d42c85fb22`): layout and copy per prompt.

## Review vs Today (s15/s42 + shipped app)
Verdict: **Pass**. Name on the photo, four big numbers, anatomy with % legend, tier bar, step rail.

Copy: 42 visible tokens in `code.html` (before: s36 · 70 / s26 · 178). Word budget 30.

## Deviations (build follows the spec, not these)
- Anatomy figures are schematic; build uses `ExerciseAnatomySection`.

Files: `screen.png`, `code.html`, `stitch.json`.
