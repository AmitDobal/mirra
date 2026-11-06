# S53 — Meal result v3 (photo + number first)

Output dir: `stitch_mirra_ai_personal_trainer/s53_meal_result_v3` · Generate: `node scripts/stitch/generate.mjs generate --prompt-file stitch/prompts/s53_meal_result_v3.md --out stitch_mirra_ai_personal_trainer/s53_meal_result_v3`
Purpose: Meal analysis result: photo hero with the name, giant kcal, three macro tiles, ingredient rows with gram chips, one Fix / Save footer. Build: AMI-204. Spec: `docs/03-engineering/visual-first-r4.md` §4.4.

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
1. Photo hero 260pt, full width, bottom corners radius 32: the same chicken-rice-avocado bowl. Top-left 40pt round `#2a2a2a` X; top-right 40pt round `#2a2a2a` refresh icon (retake). Bottom-left over a scrim: headline-lg on-surface `Chicken rice bowl`, and next to it a small chip `#2a2a2a` with three 6pt dots (two lime, one `#353534`) and label-md `Sure` (confidence).
2. Number row (no card): display-xl on-surface `642` + headline-sm on-surface-variant `kcal` on the left; on the right a 72pt ring (lime arc 23% on `#353534`) with label-lg `23%` inside, and under the ring caps on-surface-variant `OF DAY`.
3. Three stat tiles in a row (88pt tall): `PROTEIN` `58` `g` lime bar; `CARBS` `62` `g` lavender bar; `FAT` `18` `g` on-surface-variant bar.
4. One lavender chip with an info icon: `High sodium` (only warning).
5. Section header `On the plate` with lime caps link `+ ADD` on the right.
6. Ingredient rows (surface-container-low card, rows divided by 1px `#2a2a2a`, 60pt each): 40pt round food thumb, name label-lg (`Grilled chicken`, `Jasmine rice`, `Avocado`), sub body-sm on-surface-variant (`280 kcal`, `240 kcal`, `122 kcal`), right a gram chip `#2a2a2a` with pencil icon (`150 g`, `180 g`, `75 g`).
7. Sticky footer: outline pill 56pt `Fix` (1px `#454936`, on-surface) at 35% width, lime pill 56pt `Save meal` at 65%.

## Strict rules
- Visible copy budget: **24 words max** for the whole render. Numbers, units, dates, the status bar and the tab pill do not count. Use ONLY the exact strings given, same capitalization and punctuation. No sentence longer than 6 words.
- Number first: the biggest thing in every card is a number or a picture, never a sentence.
- Do NOT add: app-name headers ("Mirra Engine", "S50", version tags, "AI optimization"), engine/sensor names, "AI" pills, subtitles, explainer paragraphs, BMI, body-fat %, heart rate, VO2, XP, leaderboards, avatars of other people, social buttons, testimonials, emojis, confetti, sparkles, glow, gradients, marketing copy, or any section not listed.
- Do NOT invent colors. Tier colors only where the layout names a badge or muscle. Crimson only for the flame icon.
- If space remains, leave it as empty canvas. Do not fill it.
