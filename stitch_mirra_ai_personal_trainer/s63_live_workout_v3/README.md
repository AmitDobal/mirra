# S63 — Live workout v3 (huge numbers, thumb reach)

Project `16036285274438790381` · prompt `stitch/prompts/s63_live_workout_v3.md` · Stitch screen `fca0c75d94e84e88bf8306ae7427c035` (MOBILE, 390 x 884 pt) · build ticket AMI-209 · spec §4.11.

Purpose: Live HUD: exercise photo + name, a big rest ring, set circles, two huge steppers, one Log set CTA, three icon actions.

## Passes
1. Generate (`be7e75971c364df79d8a3cc245410f7c`): Desktop 2560 px canvas with the phone layout in the middle; the generate also produced a stock photo asset (discarded).
2. Edit → `fca0c75d94e84e88bf8306ae7427c035`: re-rendered on the MOBILE canvas (desktop canvas fix) repeating the token list.

## Review vs Today (s15/s42 + shipped app)
Verdict: **Pass**. Rest ring centrepiece, set circles, huge steppers, 64pt Log set: thumb-reach and glanceable.

Copy: 23 visible tokens in `code.html` (before: s16 · 60). Word budget 12.

## Deviations (build follows the spec, not these)
- 5 exercise pips instead of 4; build uses the real count.

Files: `screen.png`, `code.html`, `stitch.json`.
