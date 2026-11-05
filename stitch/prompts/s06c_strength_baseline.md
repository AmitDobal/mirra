# S06c — Strength baseline (Get stronger only)

Output dir: `stitch_mirra_ai_personal_trainer/s06c_strength_baseline` · Generate: `node scripts/stitch/generate.mjs generate --prompt-file stitch/prompts/s06c_strength_baseline.md --out stitch_mirra_ai_personal_trainer/s06c_strength_baseline`
Purpose: new optional quiz step shown only when the goal is Get stronger and experience is not New. Takes the place of the target step. Values set starting loads in the plan; they do not create a tier. Built in AMI-189. Arch: `docs/03-engineering/onboarding-v2-motion.md`.

## Frame + system (do not deviate)
- One iPhone screen, 390 pt wide, dark mode only, tall page (render full scroll height). Design system: **Kinetic Performance** (attached). Canvas `#131313`.
- Colors only from these tokens: surface `#131313`, surface-container-lowest `#0e0e0e`, surface-container-low `#1c1b1b`, surface-container `#201f1f`, surface-container-high `#2a2a2a`, surface-container-highest `#353534`, outline-variant `#454936`, on-surface `#e5e2e1`, on-surface-variant `#c5c9b0`, lime primary-container `#cbf150` (text on lime `#161e00`), lavender secondary `#d1beef` (text on lavender `#21143a`).
- Type: Space Grotesk for headlines, numbers, labels (uppercase labels 11px 700 tracked +0.08em). Plus Jakarta Sans for body. Headline-lg 28/34 700, headline-md 22/28 600, headline-sm 18/24 600, display-metric 38/42 700, body-md 14/20, body-sm 12/16, label-md 12/16 600.
- Shape: cards radius 24 with 1px `#2a2a2a` hairline, pills fully rounded, 20pt side margins, 16pt gutters, 28pt between sections. No drop shadows. No gradients.
- iOS status bar at top (9:41). Home indicator at bottom. No tab bar.


- **Quiz header (shared by every quiz step, exact):** 56pt row: 40pt round back button left (surface-container-high, chevron-left icon in on-surface); centred pill (surface-container, 1px `#454936` border, fully rounded, 6pt/12pt padding) containing lime caps `STEP`, then headline-sm on-surface `4`, then body-sm on-surface-variant `/ 12`; nothing on the right. 12pt below: a 6pt fully rounded track `#353534` spanning the full content width with a lime `#cbf150` fill covering 33% of it.

## Layout (below the header)
1. 24pt below: caps lime `STARTING POINT`; 8pt below: headline-md on-surface `Know your numbers?`; 6pt below: body-sm on-surface-variant `Optional. A recent set for any lift sets your starting loads. Skip what you don’t know.`
2. 20pt below: four lift cards, 12pt apart, surface-container-high, radius 24, 16pt padding:
   - **Filled card** layout: headline-sm on-surface lift name left; small lavender text button `Clear` right. 12pt below: two compact steppers side by side (16pt gutter), each surface-container radius 16, 40pt round `−`/`+` buttons (surface-container-highest) around a centred headline-md on-surface value, caps label on-surface-variant above (`WEIGHT` / `REPS`).
   - **Empty card** layout: headline-sm on-surface lift name left; lime label-md text button with a plus icon `Add set` right. Card is 64pt tall.
   - `Bench press` — filled: WEIGHT `80 kg`, REPS `8`
   - `Back squat` — filled: WEIGHT `100 kg`, REPS `5`
   - `Deadlift` — empty
   - `Overhead press` — empty
3. 16pt below: row with a 28pt lavender circle (lavender at 20%, lavender trophy icon) and body-sm on-surface-variant `Your tier starts after your first logged sessions.`
- **Footer (sticky, 16pt above home indicator):** full-width lime pill 56pt, label-lg `Continue` in `#161e00` with a small arrow-right icon after it. 8pt below: centred ghost text button 44pt tall, label-lg on-surface-variant `Not sure yet`.

## Strict rules
- Render ONLY the elements listed in Layout, in that order, with the EXACT text strings given (keep capitalization and punctuation). Data values are exact.
- Do NOT add: app-name headers, version tags ("v2.4"), "AI" or "verified" pills not listed, body-fat %, BMI, heart rate, BPM, VO2, calories burned, extra metrics, percentages not listed, streaks, XP, social or share buttons, avatars, testimonials, emojis, confetti, glow blobs, gradients, guarantees ("guaranteed", "you will"), marketing copy, or any section not listed.
- Do NOT invent new colors. No tier colors. No crimson.
- If space remains, leave it as empty canvas.
