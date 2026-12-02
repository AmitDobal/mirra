# S43b — Timeline variants: recomp / get stronger / get consistent

Project `16036285274438790381` · prompt `stitch/prompts/s43b_timeline_milestones.md` · MOBILE, 390pt wide, full scroll height. S43 for goals without a weight target (Lose fat and Build muscle keep S43). Start Nov 4 2026, no `whatIf` row. Numbers follow `goal-timeline.md` §1/§3. Arch: `docs/03-engineering/onboarding-v2-motion.md` §2.3. Build: AMI-191.

The prompt defines three variants, so each was generated from its own prompt (shared frame + one variant + strict rules) into a sub-folder.

| Folder | Variant | Final screen | Passes |
| --- | --- | --- | --- |
| `recomp/` | hold band 74.5–77.5 kg, photo milestones, commit "I commit to my 4 sessions this week." | `f2ba7c2d27ca46b994e271242c492573` | 1. generate `88f7c483497c4590b97025cb0081162f`: copy right, DESKTOP canvas, chart label in caps. 2. edit `571fc215…`: MOBILE but off-token lime `#ccff00` / lavender `#b3a9ff`, lost dividers and press progress; discarded. 3. edit from 1 with token guard: MOBILE, tokens clean, `Today 76 kg` sentence case. Pass. |
| `strength/` | stats card (first tier after 2 sessions, 17 sessions, check-in Dec 4), no chart | `edec11b623d4443194223d9eb887ad32` | 1. generate: MOBILE, copy right. Pass. |
| `consistency/` | 12-week dots grid (W1 lime border), habit milestones 14 / 30 / 66 days | `96fdddea692b490299df8df20d529ab3` | 1. generate `4da162e444e84a03ba2cfadead7d5785`: copy right, DESKTOP canvas. 2. edit: MOBILE. Pass. |

## Deviations
- `recomp/` band at 16% lavender reads as a grey slab on `#1c1b1b`; build draws it with the S43 chart tokens.
- `recomp/` milestone detail `Often in photos around weeks 8–12` wraps to two lines; acceptable.
- `strength/` `FIRST TIER` value `After 2 sessions` wraps to two lines in the third-width column; acceptable, or build may use label-md.
- `consistency/` status bar shows a stray signal glyph (Stitch chrome); ignore.
- `code.html` files may carry the full Kinetic Tailwind theme (unused tokens).

Files per folder: `screen.png`, `code.html`, `stitch.json`.
