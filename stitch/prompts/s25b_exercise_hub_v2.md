# S25b — Exercise hub v2 (search-first library)

Output dir: `stitch_mirra_ai_personal_trainer/s25b_exercise_hub_v2` · Generate: `node scripts/stitch/generate.mjs generate --prompt-file stitch/prompts/s25b_exercise_hub_v2.md --out stitch_mirra_ai_personal_trainer/s25b_exercise_hub_v2`
Purpose: the Exercise tab becomes a fast, search-first library of 300+ lifts. Visual-first like S15 Today: big tappable cards, little text. Today's lifts stay one tap away in a photo row.

## Frame + system (do not deviate)
- One iPhone screen, 390 x 844 pt, dark mode only. Design system: **Kinetic Performance** (attached). Canvas `#131313`.
- Colors only from these tokens: surface `#131313`, surface-container-lowest `#0e0e0e`, surface-container-low `#1c1b1b`, surface-container `#201f1f`, surface-container-high `#2a2a2a`, surface-container-highest `#353534`, outline-variant `#454936`, on-surface `#e5e2e1`, on-surface-variant `#c5c9b0`, lime primary-container `#cbf150` (text on lime `#161e00`), lavender secondary `#d1beef` (text on lavender `#21143a`).
- Type: Space Grotesk for headlines, numbers, labels (uppercase labels tracked +0.08em, 11px). Plus Jakarta Sans for body. Headline-lg 28/34 700, headline-sm 18/24 600, label-lg 14/18 600, body-md 14/20, body-sm 12/16.
- Shape: cards radius 24 with 1px `#2a2a2a` hairline, pills fully rounded, 20pt side margins, 12pt gaps between list cards. No drop shadows except the floating tab pill.
- iOS status bar at top (9:41). Home indicator at bottom.

## Anatomy thumbnail (reuse exactly)
- 64 x 64 rounded square (radius 18), fill `#201f1f`, containing a small standing human muscle-map silhouette (front or back view) drawn as flat regions in `#353534`, with the lift's primary muscle region filled lime `#cbf150`. No face, no texture, no glow.

## Layout (top to bottom)
1. Header row: lime dot + uppercase lime label `EXERCISE`; under it headline-lg `Exercises`. Right side: one round 40pt dark button (`#2a2a2a`, 1px `#454936` border) with a calendar icon.
2. Search field: full width, 52pt tall, fully rounded, fill `#1c1b1b`, 1px `#2a2a2a` border. Left magnifier icon (`#c5c9b0`), placeholder body-lg `Search 300+ exercises` in `#c5c9b0`.
3. Muscle chip row (horizontal, 36pt pills): `All` selected (lime fill, text `#161e00`), then dark pills (`#2a2a2a`, white text): `Chest`, `Back`, `Shoulders`, `Arms`, `Legs`, `Core` (last ones may run off the right edge).
4. Equipment chip row (horizontal, 32pt pills, `#1c1b1b` fill, 1px `#454936` border, `#c5c9b0` text, small equipment icon before each label): `Barbell`, `Dumbbells`, `Cables`, `Machine`, `Bodyweight`.
5. Section row: uppercase label `FOR TODAY` (on-surface-variant) left, label-md lime `Upper Strength` right.
6. Horizontal row of three tall photo cards (140 x 176, radius 24), each a dark gym photo of the lift with a bottom dark scrim; on the scrim label-lg white name and a small lime pill with sets × reps: `Bench Press` `4 × 8`, `Bent-Over Row` `4 × 8`, `Overhead Press` `3 × 10`. The third card is cut off by the right edge.
7. Section row: uppercase label `ALL EXERCISES` left, body-sm on-surface-variant `312` right.
8. Four result cards (surface-container-low, radius 24, 88pt tall, padding 12): anatomy thumbnail left; middle column: headline-sm white name, under it a lavender-tint chip (`#50426b` fill, text `#d1beef`, label-md) with the primary muscle plus a small equipment icon + body-sm on-surface-variant equipment name; right: a 40pt round dark button (`#2a2a2a`) with a lime plus icon.
   - `Barbell Bench Press` · `Chest` · `Barbell`
   - `Romanian Deadlift` · `Hamstrings` · `Barbell`
   - `Lat Pulldown` · `Lats` · `Cables`
   - `Goblet Squat` · `Quads` · `Kettlebell`
9. One skeleton card under them (same size, `#1c1b1b` with `#2a2a2a` placeholder bars and a placeholder square) showing more items loading. It may be cut by the tab bar.
10. Floating tab pill at the bottom (white pill, five icons, the second icon — a dumbbell — inside a lime circle), matching S25.

## Strict rules
- Render ONLY the elements listed in Layout, in that order, with the EXACT text strings given (keep capitalization). Numbers are exact.
- Do NOT add: app-name headers ("Mirra Coach", "Athletic OS", version tags), "Live AI"/"verified" pills, extra metrics, percentages, charts, ratings, streak counters, XP, leaderboards, social or share buttons, avatars, timestamps, emojis, confetti, glow blobs, gradients beyond the photo scrims, marketing copy, or any section not listed.
- Do NOT invent new colors. If space remains, leave it as empty canvas.

## State notes (implementation, not rendered here)
- Typing or picking a chip shows results only (sections 5-6 hide, label becomes `RESULTS`); a `RECENT` row of dark pills with a clock icon shows under the chips when the search is empty and recent searches exist.
- No results: centered 64pt dark circle with a magnifier, headline-sm `No matches`, body-md on-surface-variant `Try a muscle or a piece of equipment.`, dark pill `Clear filters`.
- First load: four skeleton cards instead of results.
