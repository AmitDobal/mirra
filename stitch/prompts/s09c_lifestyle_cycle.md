# S09c — Lifestyle notes + optional cycle toggle

Output dir: `stitch_mirra_ai_personal_trainer/s09c_lifestyle_cycle` · Generate: `node scripts/stitch/generate.mjs generate --prompt-file stitch/prompts/s09c_lifestyle_cycle.md --out stitch_mirra_ai_personal_trainer/s09c_lifestyle_cycle`
Purpose: optional free-text step. Female users also see one optional toggle; it only tells the coach to ask how she feels (no tracking, no dates, no medical copy). Built in AMI-189. Arch: `docs/03-engineering/onboarding-v2-motion.md`.

## Frame + system (do not deviate)
- One iPhone screen, 390 pt wide, dark mode only, single screen per variant. Design system: **Kinetic Performance** (attached). Canvas `#131313`.
- Colors only from these tokens: surface `#131313`, surface-container-lowest `#0e0e0e`, surface-container-low `#1c1b1b`, surface-container `#201f1f`, surface-container-high `#2a2a2a`, surface-container-highest `#353534`, outline-variant `#454936`, on-surface `#e5e2e1`, on-surface-variant `#c5c9b0`, lime primary-container `#cbf150` (text on lime `#161e00`), lavender secondary `#d1beef` (text on lavender `#21143a`).
- Type: Space Grotesk for headlines, numbers, labels (uppercase labels 11px 700 tracked +0.08em). Plus Jakarta Sans for body. Headline-lg 28/34 700, headline-md 22/28 600, headline-sm 18/24 600, display-metric 38/42 700, body-md 14/20, body-sm 12/16, label-md 12/16 600.
- Shape: cards radius 24 with 1px `#2a2a2a` hairline, pills fully rounded, 20pt side margins, 16pt gutters, 28pt between sections. No drop shadows. No gradients.
- iOS status bar at top (9:41). Home indicator at bottom. No tab bar.


- **Quiz header (shared by every quiz step, exact):** 56pt row: 40pt round back button left (surface-container-high, chevron-left icon in on-surface); centred pill (surface-container, 1px `#454936` border, fully rounded, 6pt/12pt padding) containing lime caps `STEP`, then headline-sm on-surface `8`, then body-sm on-surface-variant `/ 12`; nothing on the right. 12pt below: a 6pt fully rounded track `#353534` spanning the full content width with a lime `#cbf150` fill covering 67% of it.

## Variants
Render two separate screens.

### Variant A — female user (goal Lose fat)
1. 24pt below: caps lime `YOUR WORLD`; 8pt below: headline-md on-surface `Tell Mirra about your days`; 6pt below: body-sm on-surface-variant `Optional. Work hours, sleep, what you love or hate in training — anything that helps personalize.`
2. 20pt below: multiline text field 160pt tall, surface-container-high, radius 24, 16pt padding, placeholder body-md in `#8f937c`: `e.g. Desk 9–6, evenings free after 7. Hate burpees. Love heavy squats. Travel every other Thursday.`
3. 8pt below: row: body-sm on-surface-variant `Optional` left; label-md on-surface-variant `0/2000` right.
3b. 16pt below: card surface-container-low, radius 24, 16pt padding, one row: left column body-md on-surface `Flex my training around my cycle` and 4pt below body-sm on-surface-variant `Mirra asks how you feel. Nothing is tracked.`; right an iOS switch in the off state (track `#353534`, knob on-surface).
4. 16pt below: row with a 28pt lavender circle (lavender at 20%, lavender sparkles icon) and body-sm on-surface-variant `This becomes coach context for your week — not shared publicly.`
- **Footer (sticky, 16pt above home indicator):** full-width lime pill 56pt, label-lg `Continue` in `#161e00` with a small arrow-right icon after it. 8pt below: centred ghost text button 44pt tall, label-lg on-surface-variant `Skip for now`.

### Variant B — male or prefer-not user
Same as Variant A **without** item 3b (no cycle card).

## Strict rules
- Render ONLY the elements listed in Layout, in that order, with the EXACT text strings given (keep capitalization and punctuation). Data values are exact.
- Do NOT add: app-name headers, version tags ("v2.4"), "AI" or "verified" pills not listed, body-fat %, BMI, heart rate, BPM, VO2, calories burned, extra metrics, percentages not listed, streaks, XP, social or share buttons, avatars, testimonials, emojis, confetti, glow blobs, gradients, guarantees ("guaranteed", "you will"), marketing copy, or any section not listed.
- Do NOT invent new colors. No tier colors. No crimson.
- If space remains, leave it as empty canvas.
