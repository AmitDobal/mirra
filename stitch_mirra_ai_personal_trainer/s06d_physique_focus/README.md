# S06d — Physique + focus areas (female / male)

Project `16036285274438790381` · prompt `stitch/prompts/s06d_physique_focus.md` · MOBILE, 390pt wide. Optional look step, hidden for Get consistent. Same five physique ids for everyone; order and focus-chip order change by sex (§2.4). `prefer_not` uses the goal order and the neutral figure (no extra screen). Arch: `docs/03-engineering/onboarding-v2-motion.md` §2.3, §2.4, §2.7. Build: AMI-189.

The prompt defines two variants, so each was generated from its own prompt (shared frame + one variant + strict rules) into a sub-folder.

| Folder | Variant | Final screen | Passes |
| --- | --- | --- | --- |
| `female/` | female, Lose fat; `Toned & defined` selected; Glutes + Legs | `c9b8c566ce6b4e1e8bb735e3874ba07c` | 1. generate `85ce4b5242b0478096453635fad96948`: copy right, DESKTOP canvas, extra `FRONT`/`BACK` captions. 2. edit: MOBILE, captions removed. Pass. |
| `male/` | male, Build muscle; `Muscular` selected; Chest + Arms | `2b55391790a74daa944758534f9be9f6` | 1. generate `9a4ae317b4e2438d81e2033453c6046b`: MOBILE, but `Toned & defined` showed a chevron icon and extra `FRONT`/`BACK` captions. 2. edit: sparkles icon, captions removed. Pass. |

## Deviations
- Anatomy figures are simple schematic silhouettes, not the app's `AnatomyFigure`. Build uses the existing figure (female / male / `unspecified`) with the listed regions highlighted.
- Selected row's icon circle stays surface-container-high (prompt does not ask for a lime tint here; S03b does).
- Female headline wraps to two lines (`What physique are you` / `chasing?`); male fits one line. Both acceptable.
- `male/code.html` carries the full Kinetic Tailwind theme (unused tokens).

Files per folder: `screen.png`, `code.html`, `stitch.json`.
