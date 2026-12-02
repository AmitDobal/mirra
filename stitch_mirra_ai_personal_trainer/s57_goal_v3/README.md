# S57 — Goal v3 (date + ring first)

Project `16036285274438790381` · prompt `stitch/prompts/s57_goal_v3.md` · Stitch screen `73a17a7b154d4055b7ea5809a7aab26d` (MOBILE, 390 x 884 pt) · build ticket AMI-206 · spec §4.7.

Purpose: Goal screen: lime hero with the date and a progress ring, the chart with icon legend, three numbers, milestones as a badge rail, this-week rings. Sample: S43/S44 user, day 35.

## Passes
1. Generate (`73a17a7b154d4055b7ea5809a7aab26d`): layout and copy per prompt.

## Review vs Today (s15/s42 + shipped app)
Verdict: **Pass**. Lime hero with date + % ring reads at a glance; tiles and chart number-first.

Copy: 61 visible tokens in `code.html` (before: s44 · 132). Word budget 30.

## Deviations (build follows the spec, not these)
- The milestone rail is cut off by the sticky footer at this height (it scrolls); `This week` rings are below the fold.

Files: `screen.png`, `code.html`, `stitch.json`.
