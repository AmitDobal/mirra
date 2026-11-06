# S58 — Strength map v3 (body + badge grid)

Project `16036285274438790381` · prompt `stitch/prompts/s58_strength_map_v3.md` · Stitch screen `75cd3c3389c443c5bc67cab91dd54974` (MOBILE, 390 x 884 pt) · build ticket AMI-207 · spec §4.8.

Purpose: Strength map: overall badge with a ring to the next division, the body as hero, muscle groups as a 2x3 badge grid instead of a list.

## Passes
1. Generate (`b26d74fc650545159dd7dd484af93cd5`): Desktop 2560 px canvas with the phone layout in the middle.
2. Edit → `…`: still desktop canvas and lost the muscle tier fills.
3. Edit → `…`: MOBILE canvas, muscle tier fills restored, but tile badges rendered as broken icon text (`DRIVE_`).
4. Edit → `75cd3c3389c443c5bc67cab91dd54974`: tile badges redrawn as SVG hexagons; overall badge hexagon.

## Review vs Today (s15/s42 + shipped app)
Verdict: **Pass (with deviation)**. Overall badge in a ring + 2x3 badge grid replaces the list; body is the hero.

Copy: 28 visible tokens in `code.html` (before: s34 · 47). Word budget 16.

## Deviations (build follows the spec, not these)
- The overall progress ring was dropped in edit 3; build keeps `RingStat` around the badge (spec §4.8).
- Badges render as outlines tinted by tier, not filled plates; build uses `TierBadge`.
- Body figure is schematic; build uses `features/anatomy` `AnatomyPair`.

Files: `screen.png`, `code.html`, `stitch.json`.
