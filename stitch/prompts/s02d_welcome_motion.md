# S02d — Welcome with motion hero

Output dir: `stitch_mirra_ai_personal_trainer/s02d_welcome_motion` · Generate: `node scripts/stitch/generate.mjs generate --prompt-file stitch/prompts/s02d_welcome_motion.md --out stitch_mirra_ai_personal_trainer/s02d_welcome_motion`
Purpose: welcome hook after splash, before the quiz. Same copy as S02 v2; the static collage and the card's `DYNAMIC ENGINE` / `v2.4 Auto-sync` header and motto line are dropped for a looping HyperFrames hero (`welcome-hero`, abstract: a scan line passes a mirror frame and resolves into a 7-day strip; no people). Built in AMI-190. Arch: `docs/03-engineering/onboarding-v2-motion.md`.

## Frame + system (do not deviate)
- One iPhone screen, 390 pt wide, dark mode only, tall page (render full scroll height). Design system: **Kinetic Performance** (attached). Canvas `#131313`.
- Colors only from these tokens: surface `#131313`, surface-container-lowest `#0e0e0e`, surface-container-low `#1c1b1b`, surface-container `#201f1f`, surface-container-high `#2a2a2a`, surface-container-highest `#353534`, outline-variant `#454936`, on-surface `#e5e2e1`, on-surface-variant `#c5c9b0`, lime primary-container `#cbf150` (text on lime `#161e00`), lavender secondary `#d1beef` (text on lavender `#21143a`).
- Type: Space Grotesk for headlines, numbers, labels (uppercase labels 11px 700 tracked +0.08em). Plus Jakarta Sans for body. Headline-lg 28/34 700, headline-md 22/28 600, headline-sm 18/24 600, display-metric 38/42 700, body-md 14/20, body-sm 12/16, label-md 12/16 600.
- Shape: cards radius 24 with 1px `#2a2a2a` hairline, pills fully rounded, 20pt side margins, 16pt gutters, 28pt between sections. No drop shadows. No gradients.
- iOS status bar at top (9:41). Home indicator at bottom. No tab bar.

## Motion slot convention
A motion slot is where a looping HyperFrames video plays in the app. Draw it as a flat `#1c1b1b` box with radius 24 and a 1px **dashed** `#454936` border, empty inside except one tiny centred caps label in on-surface-variant: `MOTION · <clip-id>` (given below). Do not draw illustrations, people, glows or icons inside it. The label is a build note, not shipped copy.

## Layout (top to bottom)
1. 24pt below the status bar: lime pill (fully rounded, 28pt tall) with a small bolt icon and caps `AI COACH` in `#161e00`.
2. 16pt below: headline-lg on-surface, two lines `Mirror in.` / `Week out.`
3. 8pt below: body-md on-surface-variant `Snap once. Get workouts + fuel. Miss a day — we rebuild before you quit.`
4. 20pt below: motion slot 350×280pt labelled `MOTION · welcome-hero`.
5. 20pt below: lavender `#d1beef` card, radius 24, 16pt padding, three 44pt rows (each row a radius-16 strip of `#21143a` at 8% on the lavender card), each row: dark pill number (`#21143a` fill, white label-md) `01` / `02` / `03`, headline-sm `#21143a` `Plan` / `Check-in` / `Rebuild`, right-aligned body-sm `#21143a` at 70% `7-Day Biometrics` / `Visual Form Scan` / `Zero Guilt Shift`.
6. 16pt below: row: body-sm on-surface-variant `Over 14,200 weeks rebuilt` left; lime star icon + label-md on-surface `4.9/5` right.

7. **Footer (sticky, 16pt above home indicator):** full-width lime pill 56pt, label-lg `Continue` in `#161e00` with a small arrow-right icon after it. 8pt below: centred ghost text button 44pt tall, label-lg on-surface-variant `I already have an account`.

## Strict rules
- Render ONLY the elements listed in Layout, in that order, with the EXACT text strings given (keep capitalization and punctuation). Data values are exact.
- Do NOT add: app-name headers, version tags ("v2.4"), "AI" or "verified" pills not listed, body-fat %, BMI, heart rate, BPM, VO2, calories burned, extra metrics, percentages not listed, streaks, XP, social or share buttons, avatars, testimonials, emojis, confetti, glow blobs, gradients, guarantees ("guaranteed", "you will"), marketing copy, or any section not listed.
- Do NOT invent new colors. No tier colors. No crimson.
- If space remains, leave it as empty canvas.
