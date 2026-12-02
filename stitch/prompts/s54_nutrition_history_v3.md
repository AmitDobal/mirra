# S54 — Nutrition history v3 (chart first)

Output dir: `stitch_mirra_ai_personal_trainer/s54_nutrition_history_v3` · Generate: `node scripts/stitch/generate.mjs generate --prompt-file stitch/prompts/s54_nutrition_history_v3.md --out stitch_mirra_ai_personal_trainer/s54_nutrition_history_v3`
Purpose: History: one big average, the bar chart as hero, three number tiles, macro bars and a meal photo rail. Build: AMI-205. Spec: `docs/03-engineering/visual-first-r4.md` §4.5.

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
- **Tab pill:** floating pill `#e5e2e1`, 64pt tall, ~300pt wide, centered, 24pt above the home indicator, soft shadow. Five dark `#161e00` line icons, no labels: home, dumbbell, flame, line-chart, person. The active one (**flame**) sits in a 48pt lime `#cbf150` circle. Content scrolls under it.

## Layout (top to bottom)
1. Top bar 56pt: 40pt round `#2a2a2a` back button; label-lg on-surface `History` centered; 40pt round `#2a2a2a` calendar icon button right.
2. Segmented control 44pt (pill, `#1c1b1b`): `Day`, `Week` (selected: lime fill, dark text), `Month`.
3. Range row: chevron-left button, label-lg on-surface `Dec 3 – Dec 9` centered, chevron-right button (dimmed).
4. Chart card (surface-container-low, radius 24, 16pt padding): caps `AVG / DAY` then display-lg `2,140` + body-md on-surface-variant `kcal` + a lavender chip `−60`. Below, a 160pt bar chart: 7 rounded bars (W 2,050 lime, T 1,980 lime, F 2,300 lavender, S 2,340 lavender, S 1,840 lime, M 2,250 lavender, T 2,190 lime), a 1pt dashed `#454936` target line at 2,200 with label-md `2,200` at its right end, weekday letters under the bars. No legend text: lime = under, lavender = over is shown by color only.
5. Three stat tiles in a row: `ON TARGET` `5/7` with 7 tiny dots under it (5 lime, 2 lavender); `WORKOUTS` `4` with a dumbbell icon circle; `PROTEIN` `142` + `g avg`.
6. Macro bars card: three rows, each label-md on-surface left (`Protein`, `Carbs`, `Fat`), numbers right (`142 / 175 g`, `301 / 350 g`, `66 / 70 g`), 6pt bar under it (lime, lavender, on-surface-variant).
7. Section header `Meals` with lime caps link `ALL →`, then a rail of meal photo cards (photo, name, `520 kcal`).

## Strict rules
- Visible copy budget: **26 words max** for the whole render. Numbers, units, dates, the status bar and the tab pill do not count. Use ONLY the exact strings given, same capitalization and punctuation. No sentence longer than 6 words.
- Number first: the biggest thing in every card is a number or a picture, never a sentence.
- Do NOT add: app-name headers ("Mirra Engine", "S50", version tags, "AI optimization"), engine/sensor names, "AI" pills, subtitles, explainer paragraphs, BMI, body-fat %, heart rate, VO2, XP, leaderboards, avatars of other people, social buttons, testimonials, emojis, confetti, sparkles, glow, gradients, marketing copy, or any section not listed.
- Do NOT invent colors. Tier colors only where the layout names a badge or muscle. Crimson only for the flame icon.
- If space remains, leave it as empty canvas. Do not fill it.
