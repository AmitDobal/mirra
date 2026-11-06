# S59 — Muscle detail sheet v3

Project `16036285274438790381` · prompt `stitch/prompts/s59_muscle_detail_v3.md` · Stitch screen `eeb413ca245e4c6b807502599c9d19c4` (MOBILE, 390 x 884 pt) · build ticket AMI-207 · spec §4.8.

Purpose: Muscle detail bottom sheet over the strength map: badge, one bar to the next division, the next target as a big number, lifts with thumbs.

## Passes
1. Generate (`eeb413ca245e4c6b807502599c9d19c4`): layout and copy per prompt.

## Review vs Today (s15/s42 + shipped app)
Verdict: **Pass**. Bar, lime NEXT card with the target number, lifts with thumbs.

Copy: 37 visible tokens in `code.html` (before: s35 · 64). Word budget 16.

## Deviations (build follows the spec, not these)
- The dimmed strength map behind the sheet renders as plain dark; build shows the real map under a scrim.

Files: `screen.png`, `code.html`, `stitch.json`.
