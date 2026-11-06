# S71 — Personal details v3 (tile grid)

Project `16036285274438790381` · prompt `stitch/prompts/s71_personal_details_v3.md` · Stitch screen `f4ef7a7267a243bfa5f78ff1eb8cfaa9` (MOBILE, 390 x 884 pt) · build ticket AMI-213 · spec §4.17.

Purpose: Personal details: seven value tiles with icons, numbers first; units as a toggle; tap a tile to edit (editor sheets keep current behaviour).

## Passes
1. Generate (`f0b4afd6efd1431e98734afe0c493d81`): Desktop 2560 px canvas with the phone layout in the middle.
2. Edit → `f4ef7a7267a243bfa5f78ff1eb8cfaa9`: re-rendered on the MOBILE canvas (desktop canvas fix) repeating the token list.

## Review vs Today (s15/s42 + shipped app)
Verdict: **Pass**. Value tiles with icons, numbers first; 12-word budget held.

Copy: 29 visible tokens in `code.html` (before: s41 rows · ≈60). Word budget 12.

## Deviations (build follows the spec, not these)
- None beyond schematic photos and anatomy (build uses real assets and `features/anatomy`).

Files: `screen.png`, `code.html`, `stitch.json`.
