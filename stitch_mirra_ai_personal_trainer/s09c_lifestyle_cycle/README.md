# S09c — Lifestyle notes + optional cycle toggle (female / other)

Project `16036285274438790381` · prompt `stitch/prompts/s09c_lifestyle_cycle.md` · MOBILE, 390pt wide. Optional free-text step. Female users also see one optional toggle, default off; it only adds a coach-context line (no tracking, no dates, no medical copy). Shared v2 quiz header `STEP 8 / 12`, 67% track. Arch: `docs/03-engineering/onboarding-v2-motion.md` §2.4. Build: AMI-189.

The prompt defines two variants, so each was generated from its own prompt into a sub-folder (variant B = variant A without item 3b).

| Folder | Variant | Final screen | Passes |
| --- | --- | --- | --- |
| `female/` | with `Flex my training around my cycle` card | `cd339bc9b58a4af58b190edecce38ac9` | 1. generate `28c6abc456d349bd9c5644bcc1df1052`: copy right, DESKTOP canvas. 2. edit `0ab228b6…`: MOBILE but off-token lime `#d8ff5c`, system body font, button shadow; discarded. 3. edit from 1 with token guard: MOBILE, tokens clean. Kept. 4. edit `d4fa4afb…` (field fill + icon) merged the counter row into a second filled block; discarded, pass 3 re-exported. |
| `other/` | male / prefer-not, no cycle card | `f3532de057de43808350cdb5d312f406` | 1. generate `b910124cf4c84333850734f65ddb108f`: MOBILE, but the sparkles icon rendered as a chevron. 2. edit: Material `auto_awesome` icon. Pass. |

## Deviations
- `female/` (edit cap reached): the text field is `#1c1b1b` with a hairline border (spec: surface-container-high `#2a2a2a`, no border), and the coach-context icon is a single star instead of sparkles. The header pill draws `STEP 8 / 12` in one weight. Build uses the shared field, icon and `FlowHeader`, so none of these ship.
- `other/` text field is `#2a2a2a` per spec. Use it as the reference for the field.
- Prompt names a `sparkles` icon; Material Symbols calls it `auto_awesome`. Stitch draws a chevron when given the unknown name.

Files per folder: `screen.png`, `code.html`, `stitch.json`.
