# S11b — Generating your week with motion

Output dir: `stitch_mirra_ai_personal_trainer/s11b_generating_motion` · Generate: `node scripts/stitch/generate.mjs generate --prompt-file stitch/prompts/s11b_generating_motion.md --out stitch_mirra_ai_personal_trainer/s11b_generating_motion`
Purpose: wait screen while the plan is generated. Ambient HyperFrames loop on top; real progress and status text are in-app. Status line, day chips and equipment chip come from the user's answers. Replaces S11's fake telemetry (BPM, VO2, kcal). Built in AMI-190. Arch: `docs/03-engineering/onboarding-v2-motion.md`.

## Frame + system (do not deviate)
- One iPhone screen, 390 pt wide, dark mode only, single screen, no scroll. Design system: **Kinetic Performance** (attached). Canvas `#131313`.
- Colors only from these tokens: surface `#131313`, surface-container-lowest `#0e0e0e`, surface-container-low `#1c1b1b`, surface-container `#201f1f`, surface-container-high `#2a2a2a`, surface-container-highest `#353534`, outline-variant `#454936`, on-surface `#e5e2e1`, on-surface-variant `#c5c9b0`, lime primary-container `#cbf150` (text on lime `#161e00`), lavender secondary `#d1beef` (text on lavender `#21143a`).
- Type: Space Grotesk for headlines, numbers, labels (uppercase labels 11px 700 tracked +0.08em). Plus Jakarta Sans for body. Headline-lg 28/34 700, headline-md 22/28 600, headline-sm 18/24 600, display-metric 38/42 700, body-md 14/20, body-sm 12/16, label-md 12/16 600.
- Shape: cards radius 24 with 1px `#2a2a2a` hairline, pills fully rounded, 20pt side margins, 16pt gutters, 28pt between sections. No drop shadows. No gradients.
- iOS status bar at top (9:41). Home indicator at bottom. No tab bar.

## Motion slot convention
A motion slot is where a looping HyperFrames video plays in the app. Draw it as a flat `#1c1b1b` box with radius 24 and a 1px **dashed** `#454936` border, empty inside except one tiny centred caps label in on-surface-variant: `MOTION · <clip-id>` (given below). Do not draw illustrations, people, glows or icons inside it. The label is a build note, not shipped copy.

## Layout (top to bottom)
1. 24pt below the status bar: centred caps on-surface-variant `BUILDING YOUR WEEK`.
2. 20pt below: motion slot 350×350pt labelled `MOTION · generating-blueprint`.
3. 24pt below: headline-lg on-surface centred `Building your week…`
4. 8pt below: centred row: 6pt lime dot + body-md on-surface-variant `Setting your deficit…` (rotating status line; this is the Lose fat sample).
5. 24pt below: row: caps on-surface-variant `STEP 3 OF 4` left; label-md on-surface `74%` right. 8pt below: 6pt fully rounded track `#353534` with lime fill at 74%.
6. 20pt below: seven equal day chips in one row (6pt gaps), each 44×56pt, radius 16, surface-container-low: caps day letter on-surface-variant on top, caps tag below. Lift days: 1px lavender border and lavender tag `LIFT`; other days: tag on-surface-variant `REST`. Order: `M` LIFT, `T` REST, `W` LIFT, `T` REST, `F` LIFT, `S` LIFT, `S` REST.
7. 16pt below: centred row of two chips (36pt, fully rounded, surface-container-high, small icon + label-md on-surface): dumbbell icon `Full gym · Dumbbells` and clock icon `45 min sessions`.
8. Empty canvas to the bottom. No buttons.

## Strict rules
- Render ONLY the elements listed in Layout, in that order, with the EXACT text strings given (keep capitalization and punctuation). Data values are exact.
- Do NOT add: app-name headers, version tags ("v2.4"), "AI" or "verified" pills not listed, body-fat %, BMI, heart rate, BPM, VO2, calories burned, extra metrics, percentages not listed, streaks, XP, social or share buttons, avatars, testimonials, emojis, confetti, glow blobs, gradients, guarantees ("guaranteed", "you will"), marketing copy, or any section not listed.
- Do NOT invent new colors. No tier colors. No crimson.
- If space remains, leave it as empty canvas.
