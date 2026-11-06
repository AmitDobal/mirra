# S69 — Alerts v3 (icon tiles, short lines)

Project `16036285274438790381` · prompt `stitch/prompts/s69_alerts_v3.md` · Stitch screen `9359152437984b708b2a88183b356abb` (MOBILE, 390 x 884 pt) · build ticket AMI-212 · spec §4.16.

Purpose: Alerts inbox: one-line soft ask, icon filter chips, rows led by a colored icon tile, title ≤5 words, body ≤8 words, one pill.

## Passes
1. Generate (`3ab58bdd7a114abda75156010db806cd`): Desktop 2560 px canvas with the phone layout in the middle.
2. Edit → `9359152437984b708b2a88183b356abb`: re-rendered on the MOBILE canvas (desktop canvas fix) repeating the token list.

## Review vs Today (s15/s42 + shipped app)
Verdict: **Pass**. Coloured icon tiles, short titles, one pill per row, grouped by day.

Copy: 51 visible tokens in `code.html` (before: s30 · ≈170). Word budget 48.

## Deviations (build follows the spec, not these)
- The `Food` filter chip is cut off at the right edge (scrolling row).

Files: `screen.png`, `code.html`, `stitch.json`.
