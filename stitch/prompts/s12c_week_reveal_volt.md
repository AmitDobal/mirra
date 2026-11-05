# S12c — Week reveal (Volt cheers)

Output dir: `stitch_mirra_ai_personal_trainer/s12c_week_reveal_volt` · Generate: `node scripts/stitch/generate.mjs generate --prompt-file stitch/prompts/s12c_week_reveal_volt.md --out stitch_mirra_ai_personal_trainer/s12c_week_reveal_volt`
Purpose: After generating. Real plan data (day tags, workout names, minutes) come from the generated week; Volt cheers on arrival. Build: AMI-191 (rescoped). Arch: `docs/03-engineering/onboarding-v3-volt.md`.

## Frame + system (do not deviate)
- One iPhone screen, 390 pt wide, dark mode only, MOBILE portrait, single screen (no scroll unless stated). Design system: **Kinetic Performance** (attached). Canvas `#131313`.
- Colors only from these tokens: surface `#131313`, surface-container-lowest `#0e0e0e`, surface-container-low `#1c1b1b`, surface-container `#201f1f`, surface-container-high `#2a2a2a`, surface-container-highest `#353534`, outline `#8f937c`, outline-variant `#454936`, on-surface `#e5e2e1`, on-surface-variant `#c5c9b0`, lime primary-fixed `#cbf150` (text and marks on lime `#161e00`), lavender secondary `#d1beef` (text on lavender `#21143a`).
- Type: Space Grotesk for headlines, numbers, labels (uppercase labels 11px 700 tracked +0.08em). Plus Jakarta Sans for body. display-lg 48/52 700, display-metric 38/42 700, headline-lg 28/34 700, headline-md 22/28 600, headline-sm 18/24 600, body-lg 16/24 500, body-md 14/20, body-sm 12/16, label-lg 14/18 600, label-md 12/16 600.
- Shape: cards radius 24 with 1px `#2a2a2a` hairline, pills fully rounded, 20pt side margins, 16pt gutters. No drop shadows. No gradients. No glow.
- iOS status bar at top (9:41). Home indicator at bottom. No tab bar.

**Volt** is Mirra's coach character. Draw it as ONE flat vector shape, never as a person, robot, animal or emoji:
- Body: a lime `#cbf150` vertical capsule (fully rounded pill, height = 1.25 × width), flat fill, no outline, no shading, no highlight.
- Eyes: two dark `#161e00` vertical capsules, each 12% of the body width wide and 22% of the body height tall, 18% of the body width apart, centred left-right, their centres 38% down from the top of the body.
- Nothing else on the body: no mouth, no nose, no eyebrows, no arms, no legs, no hair, no clothes, no logo.
- Shadow: a flat `#0e0e0e` ellipse, 70% of the body width wide and 6pt tall, 6pt below the body.

## Header
- 48pt row 8pt below the status bar: a 40pt round back button at the left (`#2a2a2a`, chevron-left on-surface). Nothing else in the row (no progress bar after the quiz).

## Volt row (fixed spot, exact)
- 20pt below the header, at the left margin: Volt at **48pt wide × 60pt tall** (plus its shadow). State **cheer**: replace the two eyes with two small upward arcs shaped like `^ ^` (3pt round-capped `#161e00` strokes, same positions); the body floats 6pt higher above its shadow.
- To Volt's right, 12pt gap: a speech bubble, fill `#2a2a2a`, radius 20, padding 14pt vertical / 16pt horizontal, a small triangular tail on its left edge pointing at Volt's eyes, max width to the right margin. Text inside, headline-sm 18/24 600 on-surface: `Your week is ready.`. The bubble's top aligns with Volt's top.
- This bubble is the only question text on the screen. No title, no subtitle, no eyebrow above or below it.

## Plan
- 24pt below the Volt row: a row of seven day columns spanning the width, each a 44×64pt pill (radius full): letter label-lg on top, tiny caps tag under it. Lift days (M, W, F, first S): lime fill, `#161e00` text, tag `LIFT`. Other days: `#1c1b1b`, 1px `#2a2a2a`, on-surface-variant, tag `REST`.
- 20pt below: hero card full width, 150pt, lime `#cbf150` fill, radius 24, 20pt padding, `#161e00` text: label-caps `MONDAY`, then headline-lg `Upper body`, then body-md `45 min · 6 exercises`.
- 12pt below: two rows 64pt, `#1c1b1b`, radius 24, 1px `#2a2a2a`: left headline-sm on-surface name, right a pill `#2a2a2a` label-md on-surface minutes.
  - `Lower body` · `45 min`
  - `Full body` · `40 min`
- **Footer** (sticky): full-width lime `#cbf150` pill 56pt, label-lg `Looks good` in `#161e00`; 12pt below, centred text link label-md on-surface-variant `Edit answers`.

## Strict rules
- Visible copy budget: **8 words** (≤15) counting the Volt bubble, helper text and buttons; option labels (≤2 words each), numbers, units, the status bar and the header chrome do not count. Use ONLY the exact strings given, with the same capitalization and punctuation.
- Volt is the only character. Draw it exactly as specified: lime capsule, two dark capsule eyes, nothing else. Never add a mouth, limbs, a face, a robot, a mascot, a person or an emoji in its place.
- Do NOT add: app-name headers, version tags, "AI" pills, subtitles, "why we ask" text, body-fat %, BMI, heart rate, VO2, calories burned (unless listed), percentages not listed, streaks, XP, social or share buttons, avatars, testimonials, emojis, confetti, sparkles, glow, gradients, guarantees ("guaranteed", "you will"), marketing copy, or any section not listed.
- Do NOT invent new colors. No tier colors. No crimson. No desktop or tablet layout: one 390pt phone screen.
- If space remains, leave it as empty canvas.
