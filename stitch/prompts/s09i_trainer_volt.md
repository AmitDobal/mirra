# S09i — Coaching voice (trainer persona)

Output dir: `stitch_mirra_ai_personal_trainer/s09i_trainer_volt` · Generate: `node scripts/stitch/generate.mjs generate --prompt-file stitch/prompts/s09i_trainer_volt.md --out stitch_mirra_ai_personal_trainer/s09i_trainer_volt`
Purpose: PLAN step 19. The persona sets how Volt's coach talks. Portraits are the existing S09b trainer portraits. Continue needed so people can preview. Build: AMI-196. Arch: `docs/03-engineering/onboarding-v3-volt.md`.

## Frame + system (do not deviate)
- One iPhone screen, 390 pt wide, dark mode only, MOBILE portrait, single screen (no scroll unless stated). Design system: **Kinetic Performance** (attached). Canvas `#131313`.
- Colors only from these tokens: surface `#131313`, surface-container-lowest `#0e0e0e`, surface-container-low `#1c1b1b`, surface-container `#201f1f`, surface-container-high `#2a2a2a`, surface-container-highest `#353534`, outline `#8f937c`, outline-variant `#454936`, on-surface `#e5e2e1`, on-surface-variant `#c5c9b0`, lime primary-fixed `#cbf150` (text and marks on lime `#161e00`), lavender secondary `#d1beef` (text on lavender `#21143a`).
- Type: Space Grotesk for headlines, numbers, labels (uppercase labels 11px 700 tracked +0.08em). Plus Jakarta Sans for body. display-lg 48/52 700, display-metric 38/42 700, headline-lg 28/34 700, headline-md 22/28 600, headline-sm 18/24 600, body-lg 16/24 500, body-md 14/20, body-sm 12/16, label-lg 14/18 600, label-md 12/16 600.
- Shape: cards radius 24 with 1px `#2a2a2a` hairline, pills fully rounded, 20pt side margins, 16pt gutters. No drop shadows. No gradients. No glow.
- iOS status bar at top (9:41). Home indicator at bottom. No tab bar.

## Quiz header v3 (exact, shared by every quiz step)
- 48pt row, 8pt below the status bar: a 40pt round back button at the left (fill `#2a2a2a`, chevron-left icon in on-surface). 12pt to its right, a progress bar made of **three separate pill segments** (each 6pt tall, 4pt gap between them) stretching to 12pt before the counter. Segment widths: 50% / 25% / 25% of the bar. Unfilled track `#353534`; filled part lime `#cbf150` from the left of each segment. Fill now: segment 1 100%, segment 2 100%, segment 3 80%.
- At the far right of the row: label-md on-surface-variant counter `19/20`.
- 6pt under the bar: three tiny caps labels (label-caps 11px), each left-aligned under the start of its segment: `YOU`, `TRAINING`, `PLAN`. The current section `PLAN` is lime `#cbf150`; the other two are outline `#8f937c`.
- No "STEP" pill. No title under the header.

**Volt** is Mirra's coach character. Draw it as ONE flat vector shape, never as a person, robot, animal or emoji:
- Body: a lime `#cbf150` vertical capsule (fully rounded pill, height = 1.25 × width), flat fill, no outline, no shading, no highlight.
- Eyes: two dark `#161e00` vertical capsules, each 12% of the body width wide and 22% of the body height tall, 18% of the body width apart, centred left-right, their centres 38% down from the top of the body.
- Nothing else on the body: no mouth, no nose, no eyebrows, no arms, no legs, no hair, no clothes, no logo.
- Shadow: a flat `#0e0e0e` ellipse, 70% of the body width wide and 6pt tall, 6pt below the body.

## Volt row (fixed spot, exact)
- 20pt below the header, at the left margin: Volt at **48pt wide × 60pt tall** (plus its shadow). State **idle**: eyes as described, body upright, resting on its shadow.
- To Volt's right, 12pt gap: a speech bubble, fill `#2a2a2a`, radius 20, padding 14pt vertical / 16pt horizontal, a small triangular tail on its left edge pointing at Volt's eyes, max width to the right margin. Text inside, headline-sm 18/24 600 on-surface: `How should I talk to you?`. The bubble's top aligns with Volt's top.
- This bubble is the only question text on the screen. No title, no subtitle, no eyebrow above or below it.

## Answers
- 24pt below the Volt row: a 3-column × 2-row grid of persona cards, 10pt gutter, each 132pt tall, `#1c1b1b`, radius 24, 1px `#2a2a2a`. Each card: a 64pt circular portrait photo (expressive adult coach headshot on a flat `#2a2a2a` circle) centred top, 10pt below the name in label-lg on-surface, centred.
  - `Drill Sergeant`, `Sweet Spot`, `Side-Eye`, `Spark` (**selected**: fill `#2a2a2a`, 2px lime border), `Steady`, `Rival`.
- 16pt below the grid: a full-width preview strip 56pt, `#1c1b1b`, pill, 1px `#2a2a2a`: a 36pt lime circle with a `#161e00` play icon on the left, then body-md on-surface `Plot twist: that was the warm-up.`
- **Footer** (sticky): full-width lime `#cbf150` pill 56pt, label-lg `Next` in `#161e00`.

## Strict rules
- Visible copy budget: **13 words** (≤15) counting the Volt bubble, helper text and buttons; option labels (≤2 words each), numbers, units, the status bar and the header chrome do not count. Use ONLY the exact strings given, with the same capitalization and punctuation.
- Volt is the only character. Draw it exactly as specified: lime capsule, two dark capsule eyes, nothing else. Never add a mouth, limbs, a face, a robot, a mascot, a person or an emoji in its place.
- Do NOT add: app-name headers, version tags, "AI" pills, subtitles, "why we ask" text, body-fat %, BMI, heart rate, VO2, calories burned (unless listed), percentages not listed, streaks, XP, social or share buttons, avatars, testimonials, emojis, confetti, sparkles, glow, gradients, guarantees ("guaranteed", "you will"), marketing copy, or any section not listed.
- Do NOT invent new colors. No tier colors. No crimson. No desktop or tablet layout: one 390pt phone screen.
- If space remains, leave it as empty canvas.
