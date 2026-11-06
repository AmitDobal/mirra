# S62 — Exercise detail v3 (photo, numbers, body)

Output dir: `stitch_mirra_ai_personal_trainer/s62_exercise_detail_v3` · Generate: `node scripts/stitch/generate.mjs generate --prompt-file stitch/prompts/s62_exercise_detail_v3.md --out stitch_mirra_ai_personal_trainer/s62_exercise_detail_v3`
Purpose: Exercise detail: name on the photo, prescription as four big numbers, anatomy with % legend, tier as one bar, steps as three short cards, one Start CTA. Build: AMI-208. Spec: `docs/03-engineering/visual-first-r4.md` §4.10.

## Frame + system (do not deviate)
- ONE iPhone screen, 390 x 844 pt, MOBILE portrait, dark mode only. Render the first screen of the scroll. Never a desktop, tablet or web layout, never two phones, no device frame. Design system: **Kinetic Performance** (attached). Canvas `#131313`.
- Colors ONLY from these tokens: surface `#131313`, surface-container-lowest `#0e0e0e`, surface-container-low `#1c1b1b`, surface-container `#201f1f`, surface-container-high `#2a2a2a`, surface-container-highest `#353534`, outline `#8f937c`, outline-variant `#454936`, on-surface `#e5e2e1`, on-surface-variant `#c5c9b0`, lime primary-fixed `#cbf150` (text and icons on lime `#161e00`), lavender secondary `#d1beef` (text on lavender `#21143a`), lavender container `#50426b`, crimson streak `#ff6b8a` (flame icon only), tab pill `#e5e2e1`.
- Type: Space Grotesk for headlines, numbers and labels (caps labels 11px 700 tracked +0.08em). Plus Jakarta Sans for body. display-xl 56/60 700, display-lg 44/48 700, display-metric 34/38 700, headline-lg 28/34 700, headline-md 22/28 600, headline-sm 18/24 600, body-md 14/20, body-sm 12/16, label-lg 14/18 600, label-md 12/16 600.
- Shape: cards radius 24 with 1px `#2a2a2a` hairline, the lime hero card radius 32, pills fully rounded, 20pt side margins, 12pt gutters, 24pt between sections. Icons: 2pt rounded line icons (Lucide style). No drop shadows except the tab pill. No gradients except a photo's bottom scrim. No glow.
- iOS status bar at top (9:41). Home indicator at bottom.

## Today look (reuse these parts exactly; Mirra's Today screen is the reference)
- **Lime hero card:** fill `#cbf150`, radius 32, 20pt padding. Top-left a dark pill chip (`#161e00` fill, lime caps label). Big dark headline. One short dark sub line. A dark `#161e00` pill CTA 52pt with lime label + icon, and beside it a lime-on-lime outline pill (1.5pt `#161e00` at 30%) as the secondary action. A photo or visual sits on the right, radius 24.
- **Stat tile:** surface-container-low card, radius 24, 16pt padding. Caps label on-surface-variant at top. One big number (display-metric, on-surface) with a small unit or sub in body-sm on-surface-variant. Optional 48pt round photo thumb or 40pt icon circle (`#2a2a2a`) left of the number. A 4pt progress bar at the bottom (track `#353534`, fill lime or lavender).
- **Rail card:** horizontally scrolling 160pt-wide cards (surface-container-low, radius 24): 44pt round photo thumb, title headline-sm (1 line, ellipsis), lime label-md sub (`3 sets`). The last card is cut off at the right edge to show it scrolls.
- **Action row:** full-width surface-container-low card, 72pt: 48pt round photo/icon left, one number-first line (headline-sm) + one short sub (body-sm on-surface-variant), a small lime pill on the right.
- **Chip:** 32pt pill, `#2a2a2a` fill, label-md on-surface; selected = lime fill with `#161e00` text. Status chips may be lavender fill with `#21143a` text.
- **Section header:** headline-md on-surface left, lime caps label link with arrow on the right (optional).
- No tab bar on this screen.

## Layout (top to bottom)
Tier badge = a flat hexagon plate in the tier color with a darker bevel ring and a small glyph (iron one bar, bronze one chevron, silver two chevrons, gold three chevrons, platinum diamond outline, diamond faceted gem, elite five-point star, legendary crown): iron `#8f937c`/`#5d604e`, bronze `#b9825f`/`#7a4d2e`, silver `#c5c9d4`/`#878b96`, gold `#e8c15a`/`#a27e2a`, platinum `#8fd6cf`/`#4d9b93`, diamond `#9cc8ff`/`#5b88c7`, elite `#d1beef`/`#8e76b5`, legendary `#cbf150`/`#8cb01e`. Division pips: three 5pt dots under a badge, filled count = division (I = 3, II = 2, III = 1). These tier colors are allowed ONLY on badges and muscles.
1. Photo hero 300pt full width, bottom corners radius 32: a man bench pressing a barbell in a dark gym. Top-left 40pt round `#2a2a2a` back. Bottom-left over a scrim: headline-lg on-surface `Bench press`, then a chip row: lavender chip `Chest`, `#2a2a2a` chips `Barbell`, `Intermediate`.
2. Prescription card (surface-container-low, radius 24, 96pt): four equal columns divided by 1px `#2a2a2a` hairlines, each a display-metric number and a caps label under it: `4` `SETS`, `8` `REPS`, `60` `KG`, `90s` `REST`.
3. Anatomy card (surface-container-low, radius 24, 260pt): front and back flat male figures in `#353534`, chest lime, front delts and triceps lavender. Under them a two-chip legend: lime dot `Chest 70%`, lavender dot `Triceps 30%`.
4. Tier row card (72pt): a 44pt silver badge (one pip), label-lg on-surface `Silver III`, a 6pt lime bar 62% to the right with label-md on-surface-variant `→ Silver II`.
5. Section header `How to`, then a rail of three step cards (180pt wide, 110pt tall): a 28pt lime circle with a dark number (`1`, `2`, `3`) and body-md on-surface text: `Feet flat, back arched`, `Lower bar to mid-chest`, `Press up, lock out`.
6. Sticky footer: outline pill 56pt `Swap` (30% width) and lime pill 56pt `Start lift` with play icon (70%).

## Strict rules
- Visible copy budget: **30 words max** for the whole render. Numbers, units, dates, the status bar and the tab pill do not count. Use ONLY the exact strings given, same capitalization and punctuation. No sentence longer than 6 words.
- Number first: the biggest thing in every card is a number or a picture, never a sentence.
- Do NOT add: app-name headers ("Mirra Engine", "S50", version tags, "AI optimization"), engine/sensor names, "AI" pills, subtitles, explainer paragraphs, BMI, body-fat %, heart rate, VO2, XP, leaderboards, avatars of other people, social buttons, testimonials, emojis, confetti, sparkles, glow, gradients, marketing copy, or any section not listed.
- Do NOT invent colors. Tier colors only where the layout names a badge or muscle. Crimson only for the flame icon.
- If space remains, leave it as empty canvas. Do not fill it.
