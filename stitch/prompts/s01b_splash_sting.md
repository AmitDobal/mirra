# S01b — Splash: logo sting end frame

Output dir: `stitch_mirra_ai_personal_trainer/s01b_splash_sting` · Generate: `node scripts/stitch/generate.mjs generate --prompt-file stitch/prompts/s01b_splash_sting.md --out stitch_mirra_ai_personal_trainer/s01b_splash_sting`
Purpose: first screen on cold start. In the app a 1.8 s HyperFrames sting (`splash-sting`) plays once and ends on exactly this frame. Built in AMI-190; clip in AMI-185. Arch: `docs/03-engineering/onboarding-v2-motion.md`.

## Frame + system (do not deviate)
- One iPhone screen, 390 pt wide, dark mode only, single screen, no scroll. Design system: **Kinetic Performance** (attached). Canvas `#131313`.
- Colors only from these tokens: surface `#131313`, surface-container-lowest `#0e0e0e`, surface-container-low `#1c1b1b`, surface-container `#201f1f`, surface-container-high `#2a2a2a`, surface-container-highest `#353534`, outline-variant `#454936`, on-surface `#e5e2e1`, on-surface-variant `#c5c9b0`, lime primary-container `#cbf150` (text on lime `#161e00`), lavender secondary `#d1beef` (text on lavender `#21143a`).
- Type: Space Grotesk for headlines, numbers, labels (uppercase labels 11px 700 tracked +0.08em). Plus Jakarta Sans for body. Headline-lg 28/34 700, headline-md 22/28 600, headline-sm 18/24 600, display-metric 38/42 700, body-md 14/20, body-sm 12/16, label-md 12/16 600.
- Shape: cards radius 24 with 1px `#2a2a2a` hairline, pills fully rounded, 20pt side margins, 16pt gutters, 28pt between sections. No drop shadows. No gradients.
- iOS status bar at top (9:41). Home indicator at bottom. No tab bar.

## Motion slot convention
A motion slot is where a looping HyperFrames video plays in the app. Draw it as a flat `#1c1b1b` box with radius 24 and a 1px **dashed** `#454936` border, empty inside except one tiny centred caps label in on-surface-variant: `MOTION · <clip-id>` (given below). Do not draw illustrations, people, glows or icons inside it. The label is a build note, not shipped copy.

## Layout (top to bottom)
1. Empty canvas above.
2. Vertically centred: a 240×240pt motion slot labelled `MOTION · splash-sting`. Inside the slot, centred on top of the dashed box, the end-state wordmark: `Mirra` in Space Grotesk 48/52 700, tracking −0.03em, on-surface; 12pt below it a 24×4pt fully rounded lime `#cbf150` bar, centred.
3. Empty canvas below. Nothing else on the screen.

## Strict rules
- Render ONLY the elements listed in Layout, in that order, with the EXACT text strings given (keep capitalization and punctuation). Data values are exact.
- Do NOT add: app-name headers, version tags ("v2.4"), "AI" or "verified" pills not listed, body-fat %, BMI, heart rate, BPM, VO2, calories burned, extra metrics, percentages not listed, streaks, XP, social or share buttons, avatars, testimonials, emojis, confetti, glow blobs, gradients, guarantees ("guaranteed", "you will"), marketing copy, or any section not listed.
- Do NOT invent new colors. No tier colors. No crimson.
- If space remains, leave it as empty canvas.
