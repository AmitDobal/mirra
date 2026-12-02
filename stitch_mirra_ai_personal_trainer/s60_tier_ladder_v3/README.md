# S60 — Tier ladder v3 (badges, not words)

Project `16036285274438790381` · prompt `stitch/prompts/s60_tier_ladder_v3.md` · Stitch screen `83e2c52d4e3c487dbb84625ec5b65f73` (MOBILE, 390 x 884 pt) · build ticket AMI-207 · spec §4.8.

Purpose: Tier ladder: eight big badges on a vertical track with a You marker; divisions shown once as pips.

## Passes
1. Generate (`8d0488656c354ff38a4adc9e620cce4c`): Desktop 2560 px canvas with the phone layout in the middle.
2. Edit → `83e2c52d4e3c487dbb84625ec5b65f73`: re-rendered on the MOBILE canvas (desktop canvas fix) repeating the token list.

## Review vs Today (s15/s42 + shipped app)
Verdict: **Pass**. Badges carry the meaning; one line of text; `You · II` row highlighted.

Copy: 20 visible tokens in `code.html` (before: s37 · 78). Word budget 14.

## Deviations (build follows the spec, not these)
- None beyond schematic photos and anatomy (build uses real assets and `features/anatomy`).

Files: `screen.png`, `code.html`, `stitch.json`.
