# S06b — Target: down / up / hold variants

Project `16036285274438790381` · prompt `stitch/prompts/s06b_target_variants.md` · MOBILE, 390pt wide. Goal-weight step, shown only for Lose fat, Build muscle and Recomp (skipped for Get stronger / Get consistent). Layout follows S06; title, sub, range and pace adapt by goal. Shared v2 quiz header `STEP 4 / 12`, 33% track. Arch: `docs/03-engineering/onboarding-v2-motion.md` §2.3. Build: AMI-189.

The prompt defines three variants, so each was generated from its own prompt (shared frame + one variant + strict rules) into a sub-folder.

| Folder | Variant | Final screen | Passes |
| --- | --- | --- | --- |
| `down/` | Lose fat, female; 82 → 75 kg, Steady ~0.5 / Aggressive ~0.8 kg/week, ~18 weeks | `59d5d4304eee4ce3ae9937e6194313a5` | 1. generate `e6459f915a974c09ab4554c84ed30919`: copy right, real photo, DESKTOP canvas. 2. edit: MOBILE. Pass. |
| `up/` | Build muscle, male; 75 → 78 kg, Steady ~0.2 / Aggressive ~0.3 kg/week, ~14 weeks | `82bf6c47a2174bff912bfea1ec4c29c6` | 1. generate `ba83e276313a4a63ab6014b6a102b46d`: copy right, real photo, DESKTOP canvas. 2. edit: MOBILE. Pass. |
| `hold/` | Recomp, prefer-not; 76 kg holding, no pace section, `goal-recomp (poster)` motion slot instead of a person | `b7896512cf4543caa9dc4d9e88dce7c3` | 1. generate `a313b8d1c5d746a2bbf68c010dbcd905`: copy right, DESKTOP canvas. 2. edit `63f5ea31…`: MOBILE but off-token lime `#d8ff5c` and an unlisted `Skip target weight`; discarded. 3. edit from 1 with token guard `86bd9ba4…`: tokens clean, still DESKTOP. 4. edit from 3: MOBILE, tokens clean, no skip. Pass. |

`down/hero-photo.png` and `up/hero-photo.png` are the photos Stitch generated for the 350×140 hero (desaturated, low-key gym, athlete tying shoes); `*.stitch.json` holds their ids. Use them as references or source equivalent licensed photos via `imagery.ts`.

## Deviations
- `hold/` used three edit passes (the cap). Leftover drift: the header pill shows `STEP` in on-surface-variant and `4` in lime (spec: lime `STEP`, on-surface number); the lavender sync icon sits in a rounded square instead of a 28pt circle; a hairline divider sits above `Current: 76 kg`. Build uses the shared `FlowHeader` and the S06 stepper, so none of these ship.
- `down/` side margins render at about 16pt instead of 20pt. Build uses the shared 20pt margins.
- Pace hints wrap to two lines in the 160pt cards; acceptable.

Files per folder: `screen.png`, `code.html`, `stitch.json` (+ `hero-photo.*` in `down/`, `up/`).
