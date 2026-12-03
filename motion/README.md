# Mirra motion clips (HyperFrames)

Sources for the onboarding and tier-up motion clips (AMI-185, arch
`docs/03-engineering/onboarding-v2-motion.md` §3–§4). Each folder is a HyperFrames project.
`npm run motion:render` turns them into the H.264 MP4s and WebP posters the app ships.

## Rules

- **No baked copy.** The only text is the `MIRRA` wordmark in `splash-sting` and `volt-splash`.
- **Tokens only.** `_shared/kinetic.css` holds the DESIGN.md tokens as CSS variables. It is the only file here allowed to contain a hex colour. CSS uses `var(--token)`; canvas and GSAP code read tokens through `_shared/tokens.js` (`window.Kinetic`). The render script fails on any hex or numeric `rgb()` anywhere else.
- **Slot colour.** Every clip renders on the exact token of its slot. `splash-sting` uses `surface` (borderless, on the splash canvas). Every other clip uses `surface-container-low` (radius-24 card). The script checks the corner pixels of the first and last decoded frames and of the poster: each must be within ±2 of the token.
- **Deterministic.** Each clip is one paused GSAP timeline. Canvas clips draw only from timeline time. There are no timers or `Date.now()`.
- **Seamless loops.** Every loop term is periodic in `u = t / D` with an integer number of cycles, or it is an envelope that is zero at both ends. The script stages a copy with a longer duration and snapshots `t = D`. That frame must match frame 0 (SSIM ≥ 0.98). The wrap step must also be no rougher than the worst normal step.
- `projects/*/assets/_shared` is a symlink to `_shared/`, so preview and render both resolve `assets/_shared/...`.

## Clips

| Clip id | Project | Slot (pt) | px | Length | Loop | Budget |
| --- | --- | --- | --- | --- | --- | --- |
| `splash-sting` | `splash-sting/` | 240×240, S01b | 720×720 | 1.8 s | once, holds | 150 KB |
| `welcome-hero` | `welcome-hero/` | 350×280, S02d | 720×576 | 6 s | loop | 450 KB |
| `goal-{lose-fat,build-muscle,recomp,strength,consistency}` | `goal-tiles/` (`goal` variable) | 350×160, S03b | 720×336 | 4 s | loop | 160 KB each |
| `generating-blueprint` | `generating-blueprint/` | 350×350, S11b | 720×720 | 6 s | loop | 400 KB |
| `tier-sweep` | `tier-sweep/` | 350×260, S38 tier card | 720×528 | 1.5 s | once, holds | 180 KB |

Onboarding v3 retires `goal-*` (Volt's live goal flavor replaces them), `welcome-hero`, `generating-blueprint` and `splash-sting` (replaced by the Volt clips below). They stay in the render list until AMI-197 / AMI-191 remove their last import; the sources stay either way.

Posters are WebP and at most 35 KB each. Loops use their first frame as the poster. One-shots use their last frame, which is the resting state. The total for clips plus posters is capped at 2.5 MB. Live sizes are in `apps/mobile/assets/motion/manifest.json`.

- **splash-sting:** a lime energy line ignites. The `MIRRA` letters rise out of it with a per-letter blur-in. The line contracts into the 40 pt accent bar and one glint travels it. The end frame is the Stitch s01 lockup (headline-lg, 0.06em, 12 pt gap, 40×3 pt bar), centred in the slot.
- **welcome-hero:** three silk light ribbons (`secondary-fixed`, `secondary`, `primary-fixed`) twist over two drifting pools of light. Calm bands at the top and bottom fall back to the card colour.
- **goal-tiles:** one glyph per goal, drawn in a 480 design space and centred at 0.7 scale. `lose-fat` is a descending projection curve with light pulses, from a "today" dot to a "goal" ring. `build-muscle` is rising pill bars with firing fibres. `recomp` is mirrored lime and lavender comets on an infinity track, with a balance flash. `strength` is a turning bumper plate with one impact per loop. `consistency` (Get consistent) is a seven-day ring: train days are pills and rest days are lavender hairlines. A lime comet fills each day as it passes, and a check draws in the hub when the week closes.
- **generating-blueprint:** seven day capsules. A lime scan beam activates each one: the node lights and set pills drop in. The week holds, then clears back to the idle frame-0 state.
- **tier-sweep:** tier-neutral. A hex plate and frame settle, the inner hex frame draws on, one light sweep crosses the plate, a lime hex shockwave releases and lavender vertex ticks land. It holds the last 0.35 s still. The app draws the tier badge on top, so no tier colour is baked in.

## Volt (coach character)

`motion/volt/volt-spec.json` is the single source for Volt: body and eye geometry in a 120 u box, Kinetic token names, cubic-bezier eases and per-state keyframe tracks (`form`, `idle`, `cheer`, `think`, `celebrate`, `nudge`, `goal-*`). The in-app Reanimated + SVG component reads the same values. `scripts/motion/volt-spec.mjs` validates it (squash within 0.94–1.06, hop ≤ 8 u, tilt ≤ 9°, loops end on their first value) and writes `_shared/volt-spec.js`; `render.mjs` runs it first. `_shared/volt-rig.js` evaluates the tracks and `_shared/volt-draw.js` paints the pose onto a canvas (`place = { scale, x, y }` positions the 120 u box in a larger slot). No mouth, no limbs, no confetti.

Shipped Volt clips are the four brand moments of arch v3 (`docs/03-engineering/onboarding-v3-volt.md` §4.5, §5). They are 720 px wide on `surface`, and together they must stay ≤ 820 KB. Every other Volt state is drawn live in the app.

> **AMI-230:** the four Volt clips (`volt-splash`, `volt-welcome`, `volt-think`, `volt-celebrate`) are retired. The app draws Volt from `apps/mobile/assets/volt/*.webp` with `<Volt pose />`. Their rows below and the sources stay for reference; `scripts/motion/clips.config.mjs` renders only `tier-sweep`.

| Clip id | Screen | px (slot) | Length | Loop | Budget | Volt rect in the clip |
| --- | --- | --- | --- | --- | --- | --- |
| `volt-splash` | S01c | 720×720 (300 pt, 2.4 px/pt) | 2.2 s | once; last 0.25 s = idle t=0 | 120 KB | body 288 px tall, base y 415, centred; `MIRRA` top y 511 |
| `volt-welcome` | S02e | 720×624 (350 pt, 2.057 px/pt) | 4 s | loop; 7 day pills light then reset | 300 KB | body 247 px tall, top y 115 (56 pt), centred |
| `volt-think` | S11c | 720×720 (300 pt, 2.4 px/pt) | 3 s | loop; day blocks drop in, stack, clear | 250 KB | body 288 px tall, top y 154 (64 pt), centred |
| `volt-celebrate` | S43c commit (quiz spot) | 720×720 (full 120 u box, 6 px/u) | 1.6 s | once; rings fade, last 0.16 s = idle t=0 | 150 KB | body 46×56 u at box (37, 36) |

Body sizes follow Stitch `lg` (body 120 pt tall). The poster of a one-shot is its last frame, which is Volt idle, so the live `<Volt>` takes over with no pop.

**Source only (not rendered or shipped):** `volt-idle/`, `volt-cheer/`, `volt-nudge/` and `volt-goal/` (`goal` variable) preview spec states that are live in the app. Arch v3 drops the per-goal video, so they are kept only to review spec changes. `node scripts/motion/volt-contact.mjs` renders the strength and recomp previews next to the shipped clips in `docs/smoke/volt/contact.png`.

## Commands

```bash
npm run motion:render                     # all clips: render, encode, posters, gates, manifest
node scripts/motion/render.mjs goal-recomp  # one clip (manifest still covers all)
node scripts/motion/render.mjs --check      # hex gate + `hyperframes check` on every project
node scripts/motion/contact-sheet.mjs docs/smoke/ami-185   # 0/25/50/75/100 % sheets
node scripts/motion/volt-contact.mjs                        # docs/smoke/volt/contact.png
cd motion/goal-tiles && npx hyperframes preview            # live preview
```

Outputs: `apps/mobile/assets/motion/<id>.mp4`, `<id>.poster.webp`, `manifest.json`, and the typed module `apps/mobile/src/motion/clips.generated.ts` (do not edit by hand). Intermediates go to `.motion-out/`, which is gitignored. Re-runs are byte-stable.

Known `hyperframes check` warnings, all deliberate:

- `nested_structure_needs_subcomposition`: each clip is a single-scene unit.
- `first_frame_empty` on the one-shots and on `generating-blueprint`: they build up from an empty surface.
- `line_unread` on the splash wordmarks (`splash-sting`, `volt-splash`): the app holds the last frame.
- `canvas_content_at_edge` on `welcome-hero`: the ribbons run off the card edges by design.
