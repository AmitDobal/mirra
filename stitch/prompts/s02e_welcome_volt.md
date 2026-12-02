# S02e — Welcome: Volt says hi

Output dir: `stitch_mirra_ai_personal_trainer/s02e_welcome_volt` · Generate: `node scripts/stitch/generate.mjs generate --prompt-file stitch/prompts/s02e_welcome_volt.md --out stitch_mirra_ai_personal_trainer/s02e_welcome_volt`
Purpose: First screen after splash. Volt introduces itself. The slot plays `volt-welcome` (loop: Volt breathes and blinks while seven day pills light up one by one under it). Build: AMI-197. Arch: `docs/03-engineering/onboarding-v3-volt.md`.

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

Motion slot convention: a motion slot is where a HyperFrames video plays in the app. Draw it as a flat `#131313` box (same as the canvas) with radius 24 and a 1px **dashed** `#454936` border. Draw Volt inside it exactly as specified (the clip's resting frame), and one tiny centred caps label in on-surface-variant 12pt above the slot's bottom edge: `MOTION · <clip-id>` (build note, not shipped copy).

## Layout
- No quiz header. 56pt below the status bar: a motion slot 350×300pt, centred, labelled `MOTION · volt-welcome`. Inside it: Volt at **96pt wide × 120pt tall**, centred, its top 56pt below the slot top, eyes as described, body upright, resting on its shadow. 24pt below Volt's shadow, a row of seven 28×8pt pills 6pt apart, centred: the first three lime `#cbf150`, the other four `#353534`.
- 20pt below the slot, centred: a speech bubble (fill `#2a2a2a`, radius 20, padding 14/18pt, small triangular tail on its top edge pointing up at Volt). Text headline-md 22/28 600 on-surface: `Hi, I'm Volt. Your coach.`
- **Footer** (sticky, 16pt above home indicator): full-width lime `#cbf150` pill 56pt, label-lg `Let's go` in `#161e00`; 12pt below, centred text link label-md on-surface-variant `I have an account`.

## Strict rules
- Visible copy budget: **11 words** (≤15) counting the Volt bubble, helper text and buttons; option labels (≤2 words each), numbers, units, the status bar and the header chrome do not count. Use ONLY the exact strings given, with the same capitalization and punctuation.
- Volt is the only character. Draw it exactly as specified: lime capsule, two dark capsule eyes, nothing else. Never add a mouth, limbs, a face, a robot, a mascot, a person or an emoji in its place.
- Do NOT add: app-name headers, version tags, "AI" pills, subtitles, "why we ask" text, body-fat %, BMI, heart rate, VO2, calories burned (unless listed), percentages not listed, streaks, XP, social or share buttons, avatars, testimonials, emojis, confetti, sparkles, glow, gradients, guarantees ("guaranteed", "you will"), marketing copy, or any section not listed.
- Do NOT invent new colors. No tier colors. No crimson. No desktop or tablet layout: one 390pt phone screen.
- If space remains, leave it as empty canvas.
