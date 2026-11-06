# S67 — Daily check-in v3 (Volt asks, icons answer)

Output dir: `stitch_mirra_ai_personal_trainer/s67_checkin_v3` · Generate: `node scripts/stitch/generate.mjs generate --prompt-file stitch/prompts/s67_checkin_v3.md --out stitch_mirra_ai_personal_trainer/s67_checkin_v3`
Purpose: Check-in: Volt asks in the quiz spot (same as onboarding); energy, sleep and soreness are icon tiles; note and photo are icon buttons. Build: AMI-211. Spec: `docs/03-engineering/visual-first-r4.md` §4.15.

## Frame + system (do not deviate)
- ONE iPhone screen, 390 x 844 pt, MOBILE portrait, dark mode only. Single screen, no scroll. Never a desktop, tablet or web layout, never two phones, no device frame. Design system: **Kinetic Performance** (attached). Canvas `#131313`.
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
**Volt** is Mirra's coach character. Draw it as ONE flat vector shape, never as a person, robot, animal or emoji:
- Body: a lime `#cbf150` vertical capsule (fully rounded, height = 1.25 x width), flat fill, no outline, no shading.
- Eyes: two dark `#161e00` vertical capsules, each 12% of the body width wide and 22% of the body height tall, 18% of the body width apart, centred, their centres 38% down from the top of the body.
- Nothing else on the body: no mouth, nose, brows, arms, legs, hair, clothes or logo.
- Shadow: a flat `#0e0e0e` ellipse, 70% of the body width wide, 4pt tall, 4pt below the body.

1. Top-right 40pt round `#2a2a2a` X.
2. Volt row 16pt below the status bar area, left margin: Volt 48 x 60pt idle; to its right a bubble `#2a2a2a` radius 20, tail pointing at Volt, headline-sm on-surface `How are you today?`.
3. Caps `ENERGY` then five equal tiles (56pt tall, radius 16): a battery icon in each with 1 to 5 bars filled; tile 4 selected (lime fill, dark icon), others `#1c1b1b` with 1px `#2a2a2a`.
4. Caps `SLEEP` then three tiles (64pt): moon icons with one, two, three stars and label-md under the icon `Poor`, `OK`, `Great`; `Great` selected lavender fill with `#21143a` icon and text.
5. Caps `SORE?` then a row: three chips `None`, `Some` (selected lime), `Very`; under it a row of three body-part chips with tiny icons `Shoulders`, `Legs` (selected lime ring), `Back`.
6. Row of two 52pt pills `#1c1b1b` with icons only plus one word: pencil `Note`, camera `Photo`.
7. Sticky footer: lime pill 56pt `Update my day`; under it on-surface-variant text link label-md `Skip — rest counts`.

## Strict rules
- Visible copy budget: **14 words max** for the whole render. Numbers, units, dates, the status bar and the tab pill do not count. Use ONLY the exact strings given, same capitalization and punctuation. No sentence longer than 6 words.
- Number first: the biggest thing in every card is a number or a picture, never a sentence.
- Do NOT add: app-name headers ("Mirra Engine", "S50", version tags, "AI optimization"), engine/sensor names, "AI" pills, subtitles, explainer paragraphs, BMI, body-fat %, heart rate, VO2, XP, leaderboards, avatars of other people, social buttons, testimonials, emojis, confetti, sparkles, glow, gradients, marketing copy, or any section not listed.
- Do NOT invent colors. Tier colors only where the layout names a badge or muscle. Crimson only for the flame icon.
- If space remains, leave it as empty canvas. Do not fill it.
