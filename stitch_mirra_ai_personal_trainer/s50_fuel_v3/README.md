# S50 — Fuel tab v3 (visual-first)

Project `16036285274438790381` · prompt `stitch/prompts/s50_fuel_v3.md` · Stitch screen `a2b6281437ee44d695304ef03fd5038a` (MOBILE, 390 x 942 pt) · build ticket AMI-203 · spec §4.2.

Purpose: Fuel tab rebuilt like Today: one lime hero with kcal left + ring, macro tiles, a photo rail for the meal plan, water as a tap row. Sample: Wed Dec 9, 1,620 of 2,800 kcal eaten.

## Passes
1. Generate (`f957a156953a4737a9632b5bdc515aca`): layout and copy matched; the tab pill rendered icon names as text (`local_fire_department`) and `Snap meal` wrapped.
2. Edit → `a2b6281437ee44d695304ef03fd5038a`: tab pill fixed to drawn icons, CTA on one line.

## Review vs Today (s15/s42 + shipped app)
Verdict: **Pass**. Lime hero + ring, macro tiles, photo rail and water row match Today's parts 1:1. Number-first throughout.

Copy: 55 visible tokens in `code.html` (before: s18 · 83). Word budget 40.

## Deviations (build follows the spec, not these)
- None beyond schematic photos and anatomy (build uses real assets and `features/anatomy`).

Files: `screen.png`, `code.html`, `stitch.json`.
