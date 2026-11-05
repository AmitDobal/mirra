# S03c — Goal (Volt asks, tiles answer, auto-advance)

Output dir: `stitch_mirra_ai_personal_trainer/s03c_goal_volt` · Generate: `node scripts/stitch/generate.mjs generate --prompt-file stitch/prompts/s03c_goal_volt.md --out stitch_mirra_ai_personal_trainer/s03c_goal_volt`
Purpose: Quiz step 1. Single pick auto-advances 350 ms after Volt reacts, so there is no Continue button. Rendered at the moment `Lose fat` was tapped: Volt cheers. Build: AMI-195. Arch: `docs/03-engineering/onboarding-v3-volt.md`.

## Frame + system (do not deviate)
- One iPhone screen, 390 pt wide, dark mode only, MOBILE portrait, single screen (no scroll unless stated). Design system: **Kinetic Performance** (attached). Canvas `#131313`.
- Colors only from these tokens: surface `#131313`, surface-container-lowest `#0e0e0e`, surface-container-low `#1c1b1b`, surface-container `#201f1f`, surface-container-high `#2a2a2a`, surface-container-highest `#353534`, outline `#8f937c`, outline-variant `#454936`, on-surface `#e5e2e1`, on-surface-variant `#c5c9b0`, lime primary-fixed `#cbf150` (text and marks on lime `#161e00`), lavender secondary `#d1beef` (text on lavender `#21143a`).
- Type: Space Grotesk for headlines, numbers, labels (uppercase labels 11px 700 tracked +0.08em). Plus Jakarta Sans for body. display-lg 48/52 700, display-metric 38/42 700, headline-lg 28/34 700, headline-md 22/28 600, headline-sm 18/24 600, body-lg 16/24 500, body-md 14/20, body-sm 12/16, label-lg 14/18 600, label-md 12/16 600.
- Shape: cards radius 24 with 1px `#2a2a2a` hairline, pills fully rounded, 20pt side margins, 16pt gutters. No drop shadows. No gradients. No glow.
- iOS status bar at top (9:41). Home indicator at bottom. No tab bar.

## Quiz header v3 (exact, shared by every quiz step)
- 48pt row, 8pt below the status bar: a 40pt round back button at the left (fill `#2a2a2a`, chevron-left icon in on-surface). 12pt to its right, a progress bar made of **three separate pill segments** (each 6pt tall, 4pt gap between them) stretching to 12pt before the counter. Segment widths: 53% / 21% / 26% of the bar. Unfilled track `#353534`; filled part lime `#cbf150` from the left of each segment. Fill now: segment 1 10%, segment 2 0%, segment 3 0%.
- At the far right of the row: label-md on-surface-variant counter `1/19`.
- 6pt under the bar: three tiny caps labels (label-caps 11px), each left-aligned under the start of its segment: `YOU`, `TRAINING`, `PLAN`. The current section `YOU` is lime `#cbf150`; the other two are outline `#8f937c`.
- No "STEP" pill. No title under the header.

**Volt** is Mirra's coach character. Draw it as ONE flat vector shape, never as a person, robot, animal or emoji:
- Body: a lime `#cbf150` vertical capsule (fully rounded pill, height = 1.25 × width), flat fill, no outline, no shading, no highlight.
- Eyes: two dark `#161e00` vertical capsules, each 12% of the body width wide and 22% of the body height tall, 18% of the body width apart, centred left-right, their centres 38% down from the top of the body.
- Nothing else on the body: no mouth, no nose, no eyebrows, no arms, no legs, no hair, no clothes, no logo.
- Shadow: a flat `#0e0e0e` ellipse, 70% of the body width wide and 6pt tall, 6pt below the body.

## Volt row (fixed spot, exact)
- 20pt below the header, at the left margin: Volt at **48pt wide × 60pt tall** (plus its shadow). State **cheer**: replace the two eyes with two small upward arcs shaped like `^ ^` (3pt round-capped `#161e00` strokes, same positions); the body floats 6pt higher above its shadow.
- To Volt's right, 12pt gap: a speech bubble, fill `#2a2a2a`, radius 20, padding 14pt vertical / 16pt horizontal, a small triangular tail on its left edge pointing at Volt's eyes, max width to the right margin. Text inside, headline-sm 18/24 600 on-surface: `What’s the goal?`. The bubble's top aligns with Volt's top.
- This bubble is the only question text on the screen. No title, no subtitle, no eyebrow above or below it.

## Answers
- 24pt below the Volt row: a 2-column grid of answer tiles, 16pt gutter, each tile 120pt tall, icon circle top-left (16pt inset), label bottom-left (16pt inset). The fifth tile spans both columns (88pt tall, icon left, label right of it).
- Answer tile style: surface-container-low `#1c1b1b`, radius 24, 1px `#2a2a2a` hairline, a 44pt circle (`#2a2a2a`) holding a 22pt line icon in on-surface-variant, label body-lg 600 on-surface. **Selected** tile: fill `#2a2a2a`, 2px lime `#cbf150` border, icon circle filled lime with the icon in `#161e00`, a 20pt lime check circle in the top-right corner.
- Tiles in order: flame icon `Lose fat` (**selected**); dumbbell icon `Build muscle`; arrows-swap icon `Recomp`; trophy icon `Get stronger`; calendar-check icon `Get consistent` (full width).
- No footer button. Empty canvas below.

## Strict rules
- Visible copy budget: **3 words** (≤15) counting the Volt bubble, helper text and buttons; option labels (≤2 words each), numbers, units, the status bar and the header chrome do not count. Use ONLY the exact strings given, with the same capitalization and punctuation.
- Volt is the only character. Draw it exactly as specified: lime capsule, two dark capsule eyes, nothing else. Never add a mouth, limbs, a face, a robot, a mascot, a person or an emoji in its place.
- Do NOT add: app-name headers, version tags, "AI" pills, subtitles, "why we ask" text, body-fat %, BMI, heart rate, VO2, calories burned (unless listed), percentages not listed, streaks, XP, social or share buttons, avatars, testimonials, emojis, confetti, sparkles, glow, gradients, guarantees ("guaranteed", "you will"), marketing copy, or any section not listed.
- Do NOT invent new colors. No tier colors. No crimson. No desktop or tablet layout: one 390pt phone screen.
- If space remains, leave it as empty canvas.
