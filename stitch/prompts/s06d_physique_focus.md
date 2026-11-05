# S06d — Physique + focus areas (female / male)

Output dir: `stitch_mirra_ai_personal_trainer/s06d_physique_focus` · Generate: `node scripts/stitch/generate.mjs generate --prompt-file stitch/prompts/s06d_physique_focus.md --out stitch_mirra_ai_personal_trainer/s06d_physique_focus`
Purpose: optional look step (hidden for Get consistent). Same five physique ids for everyone; order and the focus-area chip order change by sex. Prefer-not users get the goal order and a neutral figure (no extra screen). Built in AMI-189. Arch: `docs/03-engineering/onboarding-v2-motion.md`.

## Frame + system (do not deviate)
- One iPhone screen, 390 pt wide, dark mode only, tall page (render full scroll height). Design system: **Kinetic Performance** (attached). Canvas `#131313`.
- Colors only from these tokens: surface `#131313`, surface-container-lowest `#0e0e0e`, surface-container-low `#1c1b1b`, surface-container `#201f1f`, surface-container-high `#2a2a2a`, surface-container-highest `#353534`, outline-variant `#454936`, on-surface `#e5e2e1`, on-surface-variant `#c5c9b0`, lime primary-container `#cbf150` (text on lime `#161e00`), lavender secondary `#d1beef` (text on lavender `#21143a`).
- Type: Space Grotesk for headlines, numbers, labels (uppercase labels 11px 700 tracked +0.08em). Plus Jakarta Sans for body. Headline-lg 28/34 700, headline-md 22/28 600, headline-sm 18/24 600, display-metric 38/42 700, body-md 14/20, body-sm 12/16, label-md 12/16 600.
- Shape: cards radius 24 with 1px `#2a2a2a` hairline, pills fully rounded, 20pt side margins, 16pt gutters, 28pt between sections. No drop shadows. No gradients.
- iOS status bar at top (9:41). Home indicator at bottom. No tab bar.


- **Quiz header (shared by every quiz step, exact):** 56pt row: 40pt round back button left (surface-container-high, chevron-left icon in on-surface); centred pill (surface-container, 1px `#454936` border, fully rounded, 6pt/12pt padding) containing lime caps `STEP`, then headline-sm on-surface `5`, then body-sm on-surface-variant `/ 12`; nothing on the right. 12pt below: a 6pt fully rounded track `#353534` spanning the full content width with a lime `#cbf150` fill covering 42% of it.

## Variants
Render two separate screens.

### Variant A — female user (goal Lose fat)
1. 24pt below: caps lime `LOOK & FEEL`; 8pt below: headline-md on-surface `What physique are you chasing?`; 6pt below: body-sm on-surface-variant `Optional. Guides split bias and volume — not a medical body type.`
2. 16pt below: five rows, 8pt apart, in this order:
   Rows: 64pt tall, surface-container-low, radius 24, 16pt padding: 36pt icon circle (surface-container-high, line icon on-surface-variant), label body-lg 600 on-surface + hint body-sm on-surface-variant, radio right (`#353534` outline off; selected = lime filled circle with `#161e00` check, row fill surface-container-high, 4pt lime left bar).
   - sparkles icon · `Toned & defined` · `Firm shape without bulk` — **selected**
   - zap icon · `Lean & cut` · `Lower body fat, visible definition`
   - activity icon · `Athletic` · `Power + movement quality`
   - shield icon · `Strong & capable` · `Strength first, aesthetics second`
   - dumbbell icon · `Muscular` · `Size and progressive overload`
3. 28pt below: row: caps on-surface-variant `FOCUS AREAS` left; label-md on-surface-variant `Pick up to 3` right.
4. 12pt below: card surface-container-low, radius 24, 16pt padding, two columns:
   - Left column 136pt wide: a female anatomy figure pair, front and back, each 64×128pt, flat silhouettes in `#353534` with muscle regions outlined by 1px `#454936`; selected regions filled lime `#cbf150` at 60% (glutes on the back view, quads on the front view). No faces, no skin tones, no shading.
   - Right column: wrap of 36pt chips (fully rounded). Unselected: surface-container-high fill, label-md on-surface. Selected: lime fill, label-md `#161e00`. Chips in this order: `Glutes` `Legs` `Core` `Arms` `Shoulders` `Back` `Chest`. Selected: `Glutes`, `Legs`.
- **Footer (sticky, 16pt above home indicator):** full-width lime pill 56pt, label-lg `Continue` in `#161e00` with a small arrow-right icon after it. 8pt below: centred ghost text button 44pt tall, label-lg on-surface-variant `Skip for now`.

### Variant B — male user (goal Build muscle)
1. 24pt below: caps lime `LOOK & FEEL`; 8pt below: headline-md on-surface `What physique are you chasing?`; 6pt below: body-sm on-surface-variant `Optional. Guides split bias and volume — not a medical body type.`
2. 16pt below: five rows, 8pt apart, in this order:
   Rows: 64pt tall, surface-container-low, radius 24, 16pt padding: 36pt icon circle (surface-container-high, line icon on-surface-variant), label body-lg 600 on-surface + hint body-sm on-surface-variant, radio right (`#353534` outline off; selected = lime filled circle with `#161e00` check, row fill surface-container-high, 4pt lime left bar).
   - zap icon · `Lean & cut` · `Lower body fat, visible definition`
   - dumbbell icon · `Muscular` · `Size and progressive overload` — **selected**
   - activity icon · `Athletic` · `Power + movement quality`
   - shield icon · `Strong & capable` · `Strength first, aesthetics second`
   - sparkles icon · `Toned & defined` · `Firm shape without bulk`
3. 28pt below: row: caps on-surface-variant `FOCUS AREAS` left; label-md on-surface-variant `Pick up to 3` right.
4. 12pt below: card surface-container-low, radius 24, 16pt padding, two columns:
   - Left column 136pt wide: a male anatomy figure pair, front and back, each 64×128pt, flat silhouettes in `#353534` with muscle regions outlined by 1px `#454936`; selected regions filled lime `#cbf150` at 60% (chest, biceps on the front view; triceps on the back view). No faces, no skin tones, no shading.
   - Right column: wrap of 36pt chips (fully rounded). Unselected: surface-container-high fill, label-md on-surface. Selected: lime fill, label-md `#161e00`. Chips in this order: `Chest` `Arms` `Shoulders` `Back` `Core` `Legs` `Glutes`. Selected: `Chest`, `Arms`.
- **Footer (sticky, 16pt above home indicator):** full-width lime pill 56pt, label-lg `Continue` in `#161e00` with a small arrow-right icon after it. 8pt below: centred ghost text button 44pt tall, label-lg on-surface-variant `Skip for now`.

## Strict rules
- Render ONLY the elements listed in Layout, in that order, with the EXACT text strings given (keep capitalization and punctuation). Data values are exact.
- Do NOT add: app-name headers, version tags ("v2.4"), "AI" or "verified" pills not listed, body-fat %, BMI, heart rate, BPM, VO2, calories burned, extra metrics, percentages not listed, streaks, XP, social or share buttons, avatars, testimonials, emojis, confetti, glow blobs, gradients, guarantees ("guaranteed", "you will"), marketing copy, or any section not listed.
- Do NOT invent new colors. No tier colors. No crimson.
- If space remains, leave it as empty canvas.
