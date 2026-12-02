# S05r — Give-back: your starting rhythm

Output dir: `stitch_mirra_ai_personal_trainer/s05r_reflect_rhythm` · Generate: `node scripts/stitch/generate.mjs generate --prompt-file stitch/prompts/s05r_reflect_rhythm.md --out stitch_mirra_ai_personal_trainer/s05r_reflect_rhythm`
Purpose: Reflection after goal + experience (not counted in progress, no header). Number comes from `scheduleDefault(goal, experience, age)`. Auto-advances after 2.4 s; tap anywhere skips. Build: AMI-195. Arch: `docs/03-engineering/onboarding-v3-volt.md`.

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

## Layout (center spot)
- No quiz header, no back button, no buttons.
- Volt at **96pt wide × 120pt tall**, centred left-right, its top at 22% of the screen height. State **cheer**: replace the two eyes with two small upward arcs shaped like `^ ^` (3pt round-capped `#161e00` strokes, same positions); the body floats 6pt higher above its shadow.
- 40pt below Volt's shadow, centred: display-lg 48/52 700 on-surface `3 days`.
- 8pt below, centred, body-lg on-surface-variant: `a week to start. Tweak anytime.`
- 24pt below, centred: a row of seven 10pt dots 10pt apart: dots 1, 3 and 5 lime `#cbf150`, the rest `#353534`.
- Nothing else.

## Strict rules
- Visible copy budget: **6 words** (≤15) counting the Volt bubble, helper text and buttons; option labels (≤2 words each), numbers, units, the status bar and the header chrome do not count. Use ONLY the exact strings given, with the same capitalization and punctuation.
- Volt is the only character. Draw it exactly as specified: lime capsule, two dark capsule eyes, nothing else. Never add a mouth, limbs, a face, a robot, a mascot, a person or an emoji in its place.
- Do NOT add: app-name headers, version tags, "AI" pills, subtitles, "why we ask" text, body-fat %, BMI, heart rate, VO2, calories burned (unless listed), percentages not listed, streaks, XP, social or share buttons, avatars, testimonials, emojis, confetti, sparkles, glow, gradients, guarantees ("guaranteed", "you will"), marketing copy, or any section not listed.
- Do NOT invent new colors. No tier colors. No crimson. No desktop or tablet layout: one 390pt phone screen.
- If space remains, leave it as empty canvas.
