# S56 — Compare v3 (full-bleed slider)

Project `16036285274438790381` · prompt `stitch/prompts/s56_compare_v3.md` · Stitch screen `553314e20d274d20908377cd51839292` (MOBILE, 390 x 884 pt) · build ticket AMI-206 · spec §4.6.

Purpose: Compare: the two photos are the screen, one drag handle, three facts as chips, one share button.

## Passes
1. Generate (`553314e20d274d20908377cd51839292`): layout and copy per prompt.

## Review vs Today (s15/s42 + shipped app)
Verdict: **Pass**. Full-bleed split, three fact chips, one CTA. 8 words.

Copy: 13 visible tokens in `code.html` (before: s23 · 96). Word budget 8.

## Deviations (build follows the spec, not these)
- None beyond schematic photos and anatomy (build uses real assets and `features/anatomy`).

Files: `screen.png`, `code.html`, `stitch.json`.
