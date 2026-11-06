# S27b — Swap / add sheet v2 (same search as the hub)

Output dir: `stitch_mirra_ai_personal_trainer/s27b_exercise_swap_v2` · Generate: `node scripts/stitch/generate.mjs generate --prompt-file stitch/prompts/s27b_exercise_swap_v2.md --out stitch_mirra_ai_personal_trainer/s27b_exercise_swap_v2`
Purpose: S27 swap sheet using the S25b search, chips and result cards. Less text than S27: one best match, then a clean list.

## Frame + system (do not deviate)
- One iPhone screen, 390 x 844 pt, dark mode only. Design system: **Kinetic Performance** (attached). Canvas `#131313`.
- Colors only from these tokens: surface `#131313`, surface-container-lowest `#0e0e0e`, surface-container-low `#1c1b1b`, surface-container `#201f1f`, surface-container-high `#2a2a2a`, surface-container-highest `#353534`, outline-variant `#454936`, on-surface `#e5e2e1`, on-surface-variant `#c5c9b0`, lime primary-container `#cbf150` (text on lime `#161e00`), lavender secondary `#d1beef` (text on lavender `#21143a`).
- Type: Space Grotesk for headlines, numbers, labels (uppercase labels tracked +0.08em, 11px). Plus Jakarta Sans for body. Headline-lg 28/34 700, headline-sm 18/24 600, label-lg 14/18 600, body-md 14/20, body-sm 12/16.
- Shape: cards radius 24 with 1px `#2a2a2a` hairline, pills fully rounded, 20pt side margins. No drop shadows.
- iOS status bar at top (9:41). Home indicator at bottom.

## Anatomy thumbnail (reuse exactly)
- 64 x 64 rounded square (radius 18), fill `#201f1f`, containing a small standing human muscle-map silhouette drawn as flat regions in `#353534`, with the lift's primary muscle region filled lime `#cbf150`. No face, no texture, no glow.

## Layout (top to bottom)
1. Top 60pt: the dimmed screen behind (`#0e0e0e`).
2. Bottom sheet filling the rest, fill `#1c1b1b`, top radius 32, 36x4 grab handle `#454936` centered.
3. Header: lime dot + uppercase lime label `MOVEMENT REPLACEMENT`, headline-lg `Swap exercise`; right a 40pt round `#2a2a2a` close button with an X.
4. Replacing strip (`#131313`, radius 16, 48pt): body-sm on-surface-variant `Replacing`, label-lg white `Barbell Bench Press`, small dark pill `4 × 8`, right lavender label-md `Chest`.
5. Search field: 52pt, fully rounded, fill `#131313`, 1px `#2a2a2a` border, magnifier icon, placeholder `Search 300+ exercises`.
6. Chip row (36pt pills): `Same muscle` selected (lime fill), `My equipment` (dark), `All` (dark).
7. Best-match card (surface-container, radius 24, 2px lime border, padding 14): small lime pill top-left `BEST MATCH` with bolt icon; row: anatomy thumbnail, headline-sm `Dumbbell Bench Press`, under it lavender-tint chip `Chest` + equipment icon + body-sm `Dumbbells`; right a lime pill button `Swap` (40pt tall).
8. Three result cards (surface-container-low, radius 24, 88pt): anatomy thumbnail, headline-sm name, lavender-tint muscle chip + equipment icon + equipment name, right a 40pt dark pill `Swap` with white text.
   - `Machine Chest Press` · `Chest` · `Machine`
   - `Push-Up` · `Chest` · `Bodyweight`
   - `Cable Chest Fly` · `Chest` · `Cables`
9. Bottom: centered label-lg on-surface-variant `Cancel`.

## Strict rules
- Render ONLY the elements listed in Layout, in that order, with the EXACT text strings given (keep capitalization). Numbers are exact.
- Do NOT add: app-name headers, "Live AI"/"verified" pills, "why this swap" paragraphs, stimulus percentages, charts, ratings, XP, avatars, timestamps, emojis, glow blobs, gradients, marketing copy, or any section not listed.
- Do NOT invent new colors. If space remains, leave it as empty canvas.

## State notes (implementation, not rendered here)
- Add mode: label `ADD TO TODAY`, title `Add exercise`, no replacing strip, no best-match card, chips are the S25b muscle chips, the button reads `Add`.
- No results: same empty state as S25b.
