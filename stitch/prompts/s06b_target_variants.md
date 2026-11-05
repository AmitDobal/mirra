# S06b — Target: down / up / hold variants

Output dir: `stitch_mirra_ai_personal_trainer/s06b_target_variants` · Generate: `node scripts/stitch/generate.mjs generate --prompt-file stitch/prompts/s06b_target_variants.md --out stitch_mirra_ai_personal_trainer/s06b_target_variants`
Purpose: goal weight step, shown only for Lose fat, Build muscle and Recomp (skipped for Get stronger and Get consistent). Layout follows S06; copy, ranges and pace section adapt by goal. Built in AMI-189. Arch: `docs/03-engineering/onboarding-v2-motion.md`.

## Frame + system (do not deviate)
- One iPhone screen, 390 pt wide, dark mode only, single screen per variant. Design system: **Kinetic Performance** (attached). Canvas `#131313`.
- Colors only from these tokens: surface `#131313`, surface-container-lowest `#0e0e0e`, surface-container-low `#1c1b1b`, surface-container `#201f1f`, surface-container-high `#2a2a2a`, surface-container-highest `#353534`, outline-variant `#454936`, on-surface `#e5e2e1`, on-surface-variant `#c5c9b0`, lime primary-container `#cbf150` (text on lime `#161e00`), lavender secondary `#d1beef` (text on lavender `#21143a`).
- Type: Space Grotesk for headlines, numbers, labels (uppercase labels 11px 700 tracked +0.08em). Plus Jakarta Sans for body. Headline-lg 28/34 700, headline-md 22/28 600, headline-sm 18/24 600, display-metric 38/42 700, body-md 14/20, body-sm 12/16, label-md 12/16 600.
- Shape: cards radius 24 with 1px `#2a2a2a` hairline, pills fully rounded, 20pt side margins, 16pt gutters, 28pt between sections. No drop shadows. No gradients.
- iOS status bar at top (9:41). Home indicator at bottom. No tab bar.

## Motion slot convention
A motion slot is where a looping HyperFrames video plays in the app. Draw it as a flat `#1c1b1b` box with radius 24 and a 1px **dashed** `#454936` border, empty inside except one tiny centred caps label in on-surface-variant: `MOTION · <clip-id>` (given below). Do not draw illustrations, people, glows or icons inside it. The label is a build note, not shipped copy.

- **Quiz header (shared by every quiz step, exact):** 56pt row: 40pt round back button left (surface-container-high, chevron-left icon in on-surface); centred pill (surface-container, 1px `#454936` border, fully rounded, 6pt/12pt padding) containing lime caps `STEP`, then headline-sm on-surface `4`, then body-sm on-surface-variant `/ 12`; nothing on the right. 12pt below: a 6pt fully rounded track `#353534` spanning the full content width with a lime `#cbf150` fill covering 33% of it.

## Variants
Render three separate screens (same frame, same header). Sample user: start Nov 4 2026.

### Variant A — `down` (goal Lose fat, female user)
## Layout for every variant (below the header)
1. 24pt below: caps lime `DIRECTION`; 8pt below: headline-md on-surface `Your target`; 6pt below: body-sm on-surface-variant `Pick a goal weight and how fast to lose.`.
2. 16pt below: photo 350×140pt, radius 16: a female athlete tying her running shoes, dark low-key gym light, desaturated, cropped tight.
3. 20pt below: card surface-container-high, radius 24, 16pt padding:
   - label-md on-surface-variant `Goal weight`.
   - Stepper row: 48pt round `−` button (surface-container-highest) left, centred display-metric on-surface `75 kg`, 48pt round `+` button right.
   - 8pt below, one row: body-sm on-surface-variant `Current: 82 kg` left; label-md lime `−7 kg overall` right.
   - 20pt below: row: label-md on-surface-variant `Pace` left; label-md on-surface `Target: ~18 weeks` right.
   - 8pt below: two pace cards side by side (16pt gutter), each surface-container, radius 16, 12pt padding: headline-sm on-surface name, label-md lavender rate, body-sm on-surface-variant hint. Selected card has a 1.5pt lime border and a lime check-circle top-right; the other has a `#353534` empty circle.
     - `Steady` · `~0.5 kg / week` · `Sustainable fat loss & muscle retention` (selected)
     - `Aggressive` · `~0.8 kg / week` · `Strict calorie deficit & high volume`
- **Footer (sticky, 16pt above home indicator):** full-width lime pill 56pt, label-lg `Continue` in `#161e00` with a small arrow-right icon after it. 8pt below: centred ghost text button 44pt tall, label-lg on-surface-variant `Skip target weight`.

### Variant B — `up` (goal Build muscle, male user)
## Layout for every variant (below the header)
1. 24pt below: caps lime `DIRECTION`; 8pt below: headline-md on-surface `Your target`; 6pt below: body-sm on-surface-variant `Pick a goal weight and how fast to gain.`.
2. 16pt below: photo 350×140pt, radius 16: a male athlete tying his training shoes, dark low-key gym light, desaturated, cropped tight.
3. 20pt below: card surface-container-high, radius 24, 16pt padding:
   - label-md on-surface-variant `Goal weight`.
   - Stepper row: 48pt round `−` button (surface-container-highest) left, centred display-metric on-surface `78 kg`, 48pt round `+` button right.
   - 8pt below, one row: body-sm on-surface-variant `Current: 75 kg` left; label-md lime `+3 kg overall` right.
   - 20pt below: row: label-md on-surface-variant `Pace` left; label-md on-surface `Target: ~14 weeks` right.
   - 8pt below: two pace cards side by side (16pt gutter), each surface-container, radius 16, 12pt padding: headline-sm on-surface name, label-md lavender rate, body-sm on-surface-variant hint. Selected card has a 1.5pt lime border and a lime check-circle top-right; the other has a `#353534` empty circle.
     - `Steady` · `~0.2 kg / week` · `Lean gain, minimal fat` (selected)
     - `Aggressive` · `~0.3 kg / week` · `Faster gain, more fat on the way`
- **Footer (sticky, 16pt above home indicator):** full-width lime pill 56pt, label-lg `Continue` in `#161e00` with a small arrow-right icon after it. 8pt below: centred ghost text button 44pt tall, label-lg on-surface-variant `Skip target weight`.

### Variant C — `hold` (goal Recomp, user chose "Prefer not" for sex)
## Layout for every variant (below the header)
1. 24pt below: caps lime `DIRECTION`; 8pt below: headline-md on-surface `Hold and rebuild`; 6pt below: body-sm on-surface-variant `Recomp keeps your weight close. Adjust a little if you want.`.
2. 16pt below: motion slot 350×140pt labelled `MOTION · goal-recomp (poster)` (no person for this user).
3. 20pt below: card surface-container-high, radius 24, 16pt padding:
   - label-md on-surface-variant `Goal weight`.
   - Stepper row: 48pt round `−` button (surface-container-highest) left, centred display-metric on-surface `76 kg`, 48pt round `+` button right.
   - 8pt below, one row: body-sm on-surface-variant `Current: 76 kg` left; label-md lime `Holding` right.
   - 20pt below: row with a 28pt lavender circle (lavender at 20%, lavender sync icon) and body-sm on-surface-variant `Your weight stays within about 1.5 kg while your training does the work.` No pace section, no pace cards.
- **Footer (sticky, 16pt above home indicator):** full-width lime pill 56pt, label-lg `Continue` in `#161e00` with a small arrow-right icon after it.

## Strict rules
- Render ONLY the elements listed in Layout, in that order, with the EXACT text strings given (keep capitalization and punctuation). Data values are exact.
- Do NOT add: app-name headers, version tags ("v2.4"), "AI" or "verified" pills not listed, body-fat %, BMI, heart rate, BPM, VO2, calories burned, extra metrics, percentages not listed, streaks, XP, social or share buttons, avatars, testimonials, emojis, confetti, glow blobs, gradients, guarantees ("guaranteed", "you will"), marketing copy, or any section not listed.
- Do NOT invent new colors. No tier colors. No crimson.
- If space remains, leave it as empty canvas.
