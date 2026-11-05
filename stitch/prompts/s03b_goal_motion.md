# S03b — Goal select with per-goal motion

Output dir: `stitch_mirra_ai_personal_trainer/s03b_goal_motion` · Generate: `node scripts/stitch/generate.mjs generate --prompt-file stitch/prompts/s03b_goal_motion.md --out stitch_mirra_ai_personal_trainer/s03b_goal_motion`
Purpose: first quiz step. The motion card above the options plays the loop of the selected goal (`goal-lose-fat`, `goal-build-muscle`, `goal-recomp`, `goal-strength`, `goal-consistency`; abstract, no people). Render the state with **Build muscle** selected. Built in AMI-189. Arch: `docs/03-engineering/onboarding-v2-motion.md`.

## Frame + system (do not deviate)
- One iPhone screen, 390 pt wide, dark mode only, single screen (scroll only if needed). Design system: **Kinetic Performance** (attached). Canvas `#131313`.
- Colors only from these tokens: surface `#131313`, surface-container-lowest `#0e0e0e`, surface-container-low `#1c1b1b`, surface-container `#201f1f`, surface-container-high `#2a2a2a`, surface-container-highest `#353534`, outline-variant `#454936`, on-surface `#e5e2e1`, on-surface-variant `#c5c9b0`, lime primary-container `#cbf150` (text on lime `#161e00`), lavender secondary `#d1beef` (text on lavender `#21143a`).
- Type: Space Grotesk for headlines, numbers, labels (uppercase labels 11px 700 tracked +0.08em). Plus Jakarta Sans for body. Headline-lg 28/34 700, headline-md 22/28 600, headline-sm 18/24 600, display-metric 38/42 700, body-md 14/20, body-sm 12/16, label-md 12/16 600.
- Shape: cards radius 24 with 1px `#2a2a2a` hairline, pills fully rounded, 20pt side margins, 16pt gutters, 28pt between sections. No drop shadows. No gradients.
- iOS status bar at top (9:41). Home indicator at bottom. No tab bar.

## Motion slot convention
A motion slot is where a looping HyperFrames video plays in the app. Draw it as a flat `#1c1b1b` box with radius 24 and a 1px **dashed** `#454936` border, empty inside except one tiny centred caps label in on-surface-variant: `MOTION · <clip-id>` (given below). Do not draw illustrations, people, glows or icons inside it. The label is a build note, not shipped copy.

- **Quiz header (shared by every quiz step, exact):** 56pt row: 40pt round back button left (surface-container-high, chevron-left icon in on-surface); centred pill (surface-container, 1px `#454936` border, fully rounded, 6pt/12pt padding) containing lime caps `STEP`, then headline-sm on-surface `1`, then body-sm on-surface-variant `/ 12`; nothing on the right. 12pt below: a 6pt fully rounded track `#353534` spanning the full content width with a lime `#cbf150` fill covering 8% of it.

## Layout (below the header)
1. 24pt below: headline-md on-surface `What’s the main goal?`; 6pt below: body-sm on-surface-variant `Pick one. You can change later.`
2. 16pt below: motion slot 350×160pt labelled `MOTION · goal-build-muscle`.
3. 16pt below: five option rows, 8pt apart, each 64pt tall, surface-container-low, radius 24, 16pt padding: left a 36pt circle (surface-container-high) with a line icon in on-surface-variant; then label body-lg 600 on-surface and under it body-sm on-surface-variant hint; right a 22pt radio circle (`#353534` outline when off).
   - flame icon · `Lose fat` · `Drop fat, keep your muscle`
   - dumbbell icon · `Build muscle` · `Add size with steady overload` — **selected**: row fill surface-container-high, 4pt lime bar on the left edge, icon circle lime-tinted (`#cbf150` at 20%) with lime icon, radio is a filled lime circle with a `#161e00` check.
   - arrows-swap icon · `Recomp` · `Same weight, new shape`
   - trophy icon · `Get stronger` · `Raise your main lifts`
   - calendar-check icon · `Get consistent` · `Train on the days you pick`
4. 16pt below: centred row: small lavender tune icon + body-sm on-surface-variant `AI adapts intensity after 3 tracked sessions.`
- **Footer (sticky, 16pt above home indicator):** full-width lime pill 56pt, label-lg `Continue` in `#161e00` with a small arrow-right icon after it.

## Strict rules
- Render ONLY the elements listed in Layout, in that order, with the EXACT text strings given (keep capitalization and punctuation). Data values are exact.
- Do NOT add: app-name headers, version tags ("v2.4"), "AI" or "verified" pills not listed, body-fat %, BMI, heart rate, BPM, VO2, calories burned, extra metrics, percentages not listed, streaks, XP, social or share buttons, avatars, testimonials, emojis, confetti, glow blobs, gradients, guarantees ("guaranteed", "you will"), marketing copy, or any section not listed.
- Do NOT invent new colors. No tier colors. No crimson.
- If space remains, leave it as empty canvas.
