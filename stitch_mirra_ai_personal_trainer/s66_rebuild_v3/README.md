# S66 — Rebuild preview v3 (week strip before → after)

Project `16036285274438790381` · prompt `stitch/prompts/s66_rebuild_v3.md` · Stitch screen `b326e0a3043247579c4bd4391b6b55d7` (MOBILE, 390 x 911 pt) · build ticket AMI-210 · spec §4.14.

Purpose: Rebuild: the week as two dot strips (before / after) inside a lime hero, three number tiles, the new schedule as photo rows, one Apply.

## Passes
1. Generate (`7f6b3b0e0e6f4a0d942932215ab8a5f3`): Desktop 2560 px canvas with the phone layout in the middle; schedule thumbs were broken images.
2. Edit → `…`: MOBILE canvas; thumbs still partly broken.
3. Edit → `…`: Thu/Sat thumbs real, Fri still broken.
4. Edit → `b326e0a3043247579c4bd4391b6b55d7`: Fri thumbnail fixed.

## Review vs Today (s15/s42 + shipped app)
Verdict: **Pass**. Lime hero with before/after week strips explains the change without sentences; three tiles.

Copy: 42 visible tokens in `code.html` (before: s21 · 188). Word budget 24.

## Deviations (build follows the spec, not these)
- None beyond schematic photos and anatomy (build uses real assets and `features/anatomy`).

Files: `screen.png`, `code.html`, `stitch.json`.
