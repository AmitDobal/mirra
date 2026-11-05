# S43b — Timeline variants: recomp / get stronger / get consistent

Output dir: `stitch_mirra_ai_personal_trainer/s43b_timeline_milestones` · Generate: `node scripts/stitch/generate.mjs generate --prompt-file stitch/prompts/s43b_timeline_milestones.md --out stitch_mirra_ai_personal_trainer/s43b_timeline_milestones`
Purpose: S43 for goals without a weight target. Lose fat and Build muscle keep S43 as is. Numbers follow `goal-timeline.md` §1/§3 milestones. Built in AMI-191. Arch: `docs/03-engineering/onboarding-v2-motion.md`.

## Frame + system (do not deviate)
- One iPhone screen, 390 pt wide, dark mode only, tall scrolling page (render the full scroll height). Design system: **Kinetic Performance** (attached). Canvas `#131313`.
- Colors only from these tokens: surface `#131313`, surface-container-lowest `#0e0e0e`, surface-container-low `#1c1b1b`, surface-container `#201f1f`, surface-container-high `#2a2a2a`, surface-container-highest `#353534`, outline-variant `#454936`, on-surface `#e5e2e1`, on-surface-variant `#c5c9b0`, lime primary-container `#cbf150` (text on lime `#161e00`), lavender secondary `#d1beef` (text on lavender `#21143a`).
- Type: Space Grotesk for headlines, numbers, labels (uppercase labels 11px 700 tracked +0.08em). Plus Jakarta Sans for body. Headline-lg 28/34 700, headline-md 22/28 600, headline-sm 18/24 600, display-metric 38/42 700, body-md 14/20, body-sm 12/16, label-md 12/16 600.
- Shape: cards radius 24 with 1px `#2a2a2a` hairline, pills fully rounded, 20pt side margins, 16pt gutters, 28pt between sections. No drop shadows. No gradients.
- iOS status bar at top (9:41). Home indicator at bottom. No tab bar.


## Variants
Render three separate screens. All share S43's frame, top bar, card style and chart style (see `stitch/prompts/s43_onboarding_timeline.md`). Start date Nov 4 2026. No `whatIf` row on these variants.

### Variant A — Recomp (hold band)
1. Top bar 56pt: round 40pt back button left (surface-container-high, chevron-left), centred caps on-surface-variant `YOUR TIMELINE`, nothing right.
2. Lime 6pt dot + caps lime `BASED ON YOUR ANSWERS`. Headline-lg on-surface, two lines: `Recomp,` / `holding 76 kg`. Body-md on-surface-variant: `Your weight should hold steady while your training does the work. Mirra tracks it as you log.`
3. Chart card (surface-container-low, radius 24, 16pt padding): row caps `PROJECTED WEIGHT` left, label-md lavender `Hold · ±1.5 kg` right. Chart 140pt tall in the S43 chart style: a horizontal lavender `#d1beef` band at 16% opacity between 74.5 and 77.5 kg across the full width, a 2pt dashed lavender line at 76 kg through its middle, an 8pt lime dot at the left start with tiny label `Today 76 kg`. Y labels `77.5` (top) `74.5` (bottom). X labels `NOV DEC JAN`. No wedge, no goal line, no trend.
   16pt below: three columns with 1px `#454936` dividers: `BAND` / `74.5–77.5 kg` · `NEXT` / `Photo · Dec 2` · `WEEKS` / `12`.
4. Section caps `MILESTONES`. Card (surface-container-low, radius 24) with three 52pt rows joined on the left by a thin vertical `#454936` line through 10pt hollow lavender circles (the last circle filled lime). Each row: title body-md on-surface, detail body-sm on-surface-variant, right-aligned label-md on-surface value.
   - `Progress photo` / `Week 4` / `Dec 2`
   - `Progress photo` / `Week 8` / `Dec 30`
   - `First visible change` / `Often in photos around weeks 8–12` / `Dec 30 – Jan 27`
5. Section caps `WHAT YOU PICKED`. Card (surface-container-low, radius 24), 52pt rows, label body-md on-surface left, value body-md on-surface-variant right, 1px `#454936` 30% dividers:
   `Goal` → `Recomp` · `Weight` → `76 kg · hold` · `Training` → `4 days · 45 min` · `Experience` → `1–2 years` · `Daily fuel` → `2,450 kcal · 160 g protein`
   Under the card, right-aligned lime label-md link `Edit answers`.
6. Commit block: body-md on-surface centred `I commit to my 4 sessions this week.` 16pt above a full-width lime pill 56pt: fingerprint icon + label-lg `Hold to commit` (`#161e00`). Show press progress: left 40% of the pill `#b0d434`, rest lime.
7. Centred ghost text button 44pt, label-lg on-surface-variant `Not now`.
8. Body-sm on-surface-variant centred: `Estimate based on your pace and plan. Not medical advice.` Then 32pt bottom space.

### Variant B — Get stronger (milestones, no chart)
1. Top bar 56pt: round 40pt back button left (surface-container-high, chevron-left), centred caps on-surface-variant `YOUR TIMELINE`, nothing right.
2. Lime 6pt dot + caps lime `BASED ON YOUR ANSWERS`. Headline-lg on-surface, two lines: `Get stronger,` / `step by step`. Body-md on-surface-variant: `Strength usually climbs first. Your tiers start after your first logged sessions.`
3. Stats card (surface-container-low, radius 24, 16pt padding): caps `YOUR FIRST MONTH` left, label-md lavender `4 sessions / week` right. 16pt below: three columns with 1px `#454936` dividers: `FIRST TIER` / `After 2 sessions` · `SESSIONS` / `17` · `CHECK-IN` / `Dec 4`. No chart.
4. Section caps `MILESTONES`. Card (surface-container-low, radius 24) with three 52pt rows joined on the left by a thin vertical `#454936` line through 10pt hollow lavender circles (the last circle filled lime). Each row: title body-md on-surface, detail body-sm on-surface-variant, right-aligned label-md on-surface value.
   - `Strength usually climbs first` / `Weeks 2–6` / `Nov 18 – Dec 16`
   - `First tier` / `After 2 logged sessions` / `Soon`
   - `30-day check` / `13 of 17 sessions` / `Dec 4`
5. Section caps `WHAT YOU PICKED`. Card (surface-container-low, radius 24), 52pt rows, label body-md on-surface left, value body-md on-surface-variant right, 1px `#454936` 30% dividers:
   `Goal` → `Get stronger` · `Training` → `4 days · 60 min` · `Experience` → `1–2 years` · `Lifts` → `Bench 80 kg × 8 · Squat 100 kg × 5` · `Daily fuel` → `2,700 kcal · 170 g protein`
   Under the card, right-aligned lime label-md link `Edit answers`.
6. Commit block: body-md on-surface centred `I commit to my 4 sessions and logging every set.` 16pt above a full-width lime pill 56pt: fingerprint icon + label-lg `Hold to commit` (`#161e00`). Show press progress: left 40% of the pill `#b0d434`, rest lime.
7. Centred ghost text button 44pt, label-lg on-surface-variant `Not now`.
8. Body-sm on-surface-variant centred: `Estimate based on your pace and plan. Not medical advice.` Then 32pt bottom space.

### Variant C — Get consistent (habit, week dots)
1. Top bar 56pt: round 40pt back button left (surface-container-high, chevron-left), centred caps on-surface-variant `YOUR TIMELINE`, nothing right.
2. Lime 6pt dot + caps lime `BASED ON YOUR ANSWERS`. Headline-lg on-surface, two lines: `4 days a week,` / `starting Nov 4`. Body-md on-surface-variant: `Habits take time. Research puts the median at about 66 days, and it varies a lot.`
3. Week-dots card (surface-container-low, radius 24, 16pt padding): caps `YOUR FIRST 12 WEEKS` left, label-md lavender `4 sessions / week` right. 16pt below: a grid of 12 week cells in 3 rows of 4 (8pt gaps); each cell: caps on-surface-variant `W1`…`W12` and four 8pt hollow circles in `#454936`. Cell `W1` has a 1px lime border. No chart, no lines.
4. Section caps `MILESTONES`. Card (surface-container-low, radius 24) with three 52pt rows joined on the left by a thin vertical `#454936` line through 10pt hollow lavender circles (the last circle filled lime). Each row: title body-md on-surface, detail body-sm on-surface-variant, right-aligned label-md on-surface value.
   - `Two weeks in` / `6 of 8 sessions` / `Nov 18`
   - `30 days` / `13 of 17 sessions` / `Dec 4`
   - `Habit window` / `About 66 days, varies a lot` / `Jan 9`
5. Section caps `WHAT YOU PICKED`. Card (surface-container-low, radius 24), 52pt rows, label body-md on-surface left, value body-md on-surface-variant right, 1px `#454936` 30% dividers:
   `Goal` → `Get consistent` · `Training` → `4 days · 30 min` · `Experience` → `New` · `Daily fuel` → `2,100 kcal · 120 g protein`
   Under the card, right-aligned lime label-md link `Edit answers`.
6. Commit block: body-md on-surface centred `I commit to showing up 4 days this week.` 16pt above a full-width lime pill 56pt: fingerprint icon + label-lg `Hold to commit` (`#161e00`). Show press progress: left 40% of the pill `#b0d434`, rest lime.
7. Centred ghost text button 44pt, label-lg on-surface-variant `Not now`.
8. Body-sm on-surface-variant centred: `Estimate based on your pace and plan. Not medical advice.` Then 32pt bottom space.

## Strict rules
- Render ONLY the elements listed in Layout, in that order, with the EXACT text strings given (keep capitalization and punctuation). Data values are exact.
- Do NOT add: app-name headers, version tags ("v2.4"), "AI" or "verified" pills not listed, body-fat %, BMI, heart rate, BPM, VO2, calories burned, extra metrics, percentages not listed, streaks, XP, social or share buttons, avatars, testimonials, emojis, confetti, glow blobs, gradients, guarantees ("guaranteed", "you will"), marketing copy, or any section not listed.
- Do NOT invent new colors. No tier colors. No crimson.
- If space remains, leave it as empty canvas.
