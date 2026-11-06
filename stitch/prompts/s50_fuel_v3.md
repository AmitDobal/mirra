# S50 — Fuel tab v3 (visual-first)

Output dir: `stitch_mirra_ai_personal_trainer/s50_fuel_v3` · Generate: `node scripts/stitch/generate.mjs generate --prompt-file stitch/prompts/s50_fuel_v3.md --out stitch_mirra_ai_personal_trainer/s50_fuel_v3`
Purpose: Fuel tab rebuilt like Today: one lime hero with kcal left + ring, macro tiles, a photo rail for the meal plan, water as a tap row. Sample: Wed Dec 9, 1,620 of 2,800 kcal eaten. Build: AMI-203. Spec: `docs/03-engineering/visual-first-r4.md` §4.2.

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
1. Header row (48pt): headline-lg on-surface `Fuel` left. Right: a 40pt round `#2a2a2a` button with a bar-chart icon (history). No other text.
2. **Lime hero card** (Today look), 200pt tall: dark pill chip `LEFT TODAY`; display-xl dark number `1,180` with label-lg dark `kcal` after it; dark body-md `of 2,800`. Right side: a 112pt ring (track `#161e00` at 15%, 10pt stroke, dark `#161e00` arc at 58%), inside it label-lg dark `58%`. Bottom row: dark pill CTA `Snap meal` with camera icon, then outline pill `Log` with plus icon.
3. Three equal stat tiles in one row (no thumbs, 104pt tall): caps `PROTEIN` / big `112` + body-sm `/175 g` / lime bar 64%; caps `CARBS` / `210` + `/350 g` / lavender bar 60%; caps `FAT` / `48` + `/70 g` / on-surface-variant bar 68%.
4. Section header `Today's plan` with a lavender status chip `3/4` right after the title; at the far right three 36pt round `#2a2a2a` icon buttons: sliders (food prefs), plus (add item), message-circle (ask coach). No text links.
5. Rail of 4 meal cards, each 150pt wide: a square food photo on top (radius 20) with a small caps chip on the photo (`BREAKFAST`, `LUNCH`, `SNACK`, `DINNER`), under it the meal name in label-lg (`Oats & berries`, `Chicken rice bowl`, `Greek yogurt`, `Salmon & greens`), then a number line `520 kcal` in on-surface-variant. The first three show a small lime check circle on the photo (logged). The fourth shows a small lime pill `Log` instead.
6. **Action row**: 48pt round `#2a2a2a` icon circle with a water-drop icon in lavender; line `1.2 / 2.75 L`; under it a row of 11 tiny 6pt pills (first 5 lavender, rest `#353534`); right: lime pill `+250`.
7. (May be cut by the tab pill) section header `Logged` with caps lavender `3` on the right.

## Strict rules
- Visible copy budget: **40 words max** for the whole render. Numbers, units, dates, the status bar and the tab pill do not count. Use ONLY the exact strings given, same capitalization and punctuation. No sentence longer than 6 words.
- Number first: the biggest thing in every card is a number or a picture, never a sentence.
- Do NOT add: app-name headers ("Mirra Engine", "S50", version tags, "AI optimization"), engine/sensor names, "AI" pills, subtitles, explainer paragraphs, BMI, body-fat %, heart rate, VO2, XP, leaderboards, avatars of other people, social buttons, testimonials, emojis, confetti, sparkles, glow, gradients, marketing copy, or any section not listed.
- Do NOT invent colors. Tier colors only where the layout names a badge or muscle. Crimson only for the flame icon.
- If space remains, leave it as empty canvas. Do not fill it.
