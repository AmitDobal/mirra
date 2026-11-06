# S70 — You v3 (tiles first, settings last)

Project `16036285274438790381` · prompt `stitch/prompts/s70_you_v3.md` · Stitch screen `b933cea282a94e8b97e526ebddae77ae` (MOBILE, 390 x 1014 pt) · build ticket AMI-213 · spec §4.17.

Purpose: You tab: profile card with body chips, goal tile, rank + strength tiles, credits ring, trainer faces, then icon settings rows.

## Passes
1. Generate (`f460733508b44d958ba1a87b50e742d8`): Desktop 2560 px canvas with the phone layout in the middle; it added `Joined Nov 4`, `Primary Goal`, `Top up`, `SWITCH VOICE`, `OPEN COACH`, trainer names and corner labels.
2. Edit → `b933cea282a94e8b97e526ebddae77ae`: MOBILE canvas, extras removed.

## Review vs Today (s15/s42 + shipped app)
Verdict: **Pass (with deviation)**. Profile chips, goal row, rank/strength tiles, credits ring, trainer faces, icon settings rows.

Copy: 37 visible tokens in `code.html` (before: s41 · 234). Word budget 40.

## Deviations (build follows the spec, not these)
- The edit added a `Profile` title and a gear icon; build has no title (tab is self-evident) and no gear (settings are the rows).
- The Strength tile badge renders as a shield; build uses `TierBadge`.

Files: `screen.png`, `code.html`, `stitch.json`.
