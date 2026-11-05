# Mirra onboarding motion style board (HyperFrames)

Five HyperFrames compositions for onboarding. Each is a short deterministic sting or a seamless loop. They are rendered to H.264 MP4 and play inside the app.

- **No baked copy.** The only text is the `MIRRA` wordmark in `splash_sting`. The app renders all other copy natively.
- **Edges are invisible.** Every clip's background is the exact surface token it sits on: `surface #131313` for full screen, `surface-container-low #1c1b1b` for goal cards. Glows fall off to that colour before the frame edge. The colour was checked after decode: the corner pixel is `131313`.
- **Palette:** tokens from `stitch_mirra_ai_personal_trainer/kinetic_performance/DESIGN.md` only. These are `primary-fixed #cbf150`, `primary-fixed-dim #b0d434`, `secondary #d1beef`, `secondary-fixed #ebdcff`, `surface-container* #201f1f/#2a2a2a/#353534`, `outline-variant #454936`, `on-surface-variant #c5c9b0` and `#ffffff`.
- **Deterministic.** Each clip is one paused GSAP timeline. The canvas clips draw only from timeline time. Randomness is seeded (mulberry32). There are no timers or `Date.now()`.
- **Seamless loops.** Every loop term is periodic in `u = t / D` with an integer number of cycles, or it is an envelope that is exactly zero at both ends. The frame at `t = D` is identical to frame 0. A `hyperframes snapshot` at 0 s and at D s gives PSNR = inf. The wrap step from the last frame to the first frame has the same PSNR as any other frame step, so there is no pop.

## Encode spec

- H.264 High@4.0, `yuv420p`, BT.709 tagged (limited range), 30 fps, `+faststart`, no audio, x264 `veryslow`, `-tune animation`.
- The master is a lossless HyperFrames PNG sequence. The CRF for each clip is listed below.
- `./build.sh` rebuilds everything from source.

## Display

Full-screen clips are 9:16. Play them with `resizeMode="cover"` (expo-video `contentFit="cover"`). On a 390×844 pt screen this crops about 42 pt off each side. All content is kept inside the centre-safe area.

| Clip | File | Duration | Size | Bytes | Loop | CRF |
| --- | --- | --- | --- | --- | --- | --- |
| Splash sting | `renders/splash_sting.mp4` | 2.0 s | 1080×1920 | 119,085 (116 KB) | once | 16 |
| Welcome loop | `renders/welcome_loop.mp4` | 5.0 s | 720×1280 | 542,599 (530 KB) | seamless | 26 |
| Goal · lose fat | `renders/goal_lose_fat.mp4` | 4.0 s | 480×480 | 87,093 (85 KB) | seamless | 16 |
| Goal · build muscle | `renders/goal_build_muscle.mp4` | 4.0 s | 480×480 | 54,035 (53 KB) | seamless | 16 |
| Goal · recomp | `renders/goal_recomp.mp4` | 4.0 s | 480×480 | 117,534 (115 KB) | seamless | 20 |
| Goal · strength | `renders/goal_strength.mp4` | 4.0 s | 480×480 | 86,732 (85 KB) | seamless | 16 |
| Generating week | `renders/generating_week.mp4` | 6.0 s | 720×1280 | 214,652 (210 KB) | seamless | 16 |
| Commit success | `renders/commit_success.mp4` | 1.4 s | 720×1280 | 65,006 (63 KB) | once | 16 |

The MP4s total about 1.26 MB.

Each clip has a poster PNG with the same name. Use it as the reduced-motion fallback and as the first paint while the video loads.

- For loops, the poster is the first frame, so the hand-off into playback is seamless.
- For the two play-once clips (`splash_sting`, `commit_success`), the poster is the **final resting frame**. Their first frame is an empty surface, which would be useless as a static fallback.

## Clips

### 1. `splash_sting/` (once, 2.0 s, 1080×1920)

- **Purpose:** brand sting on cold start, after the native launch screen, which is a plain `#131313` surface.
- **Motion:**
  1. A lime energy line ignites from the centre, wide and hot, with a white core and a lime bloom.
  2. The `MIRRA` letters rise out of it with a per-letter blur-in and converging tracking.
  3. The line contracts into the 40 pt accent bar while its glow cools to `shadow-sm`.
  4. One glint travels the bar.
  5. The ambient lime (top-left) and lavender (bottom-right) washes settle in.
  6. The last 0.45 s is a still hold that matches Stitch `s01_splash`.
- **Where:** the `s01_splash` route. When the clip ends, cross-fade or route to `s02`.
- **Tokens:** `surface`, `primary #ffffff` wordmark (Space Grotesk 700, 0.06em tracking, uppercase, shipped as `assets/fonts/SpaceGrotesk-700-latin.woff2`), `primary-fixed` bar and glow, `secondary-fixed` wash.
- **Size:** 1080 wide, so the wordmark edges stay crisp.

### 2. `welcome_loop/` (seamless, 5.0 s, 720×1280)

- **Purpose:** an abstract athletic-energy backdrop behind the welcome headline (`s02_welcome_hook`).
- **Motion:** three silk light ribbons made of 14–22 hairline strands that twist around a slowly travelling centreline. From back to front they are a faint `secondary-fixed` ribbon, a `secondary` ribbon and a `primary-fixed` hero ribbon. Behind them, 80 particles move on closed orbits in 3 parallax layers, over two drifting pools of light.
- **Calm zones:** the energy lives in the 30–72% height band. The top ~25% and bottom ~25% fade back to exact `#131313`, so headline and CTA sit on a calm surface.
- **Where:** a full-bleed background layer under the `s02` content.
- **Tokens:** `surface`, `primary-fixed`, `secondary`, `secondary-fixed`.
- **Size:** 720 is enough for soft light; this clip carries most of the bitrate budget.

### 3. `goal_loops/` (seamless, 4 × 4.0 s, 480×480)

- **Purpose:** one hero glyph per goal card (about 160×160 pt at @3x).
- **Variable:** one composition with a `goal` enum variable. Render with `--variables '{"goal":"recomp"}'`.
- **Family look:** the background is `surface-container-low #1c1b1b`, which is the Stitch `s03` goal-card fill. Each glyph has a lime hero stroke with a soft glow, a lavender counterpart, `#2a2a2a/#353534` structure, and is centred with an empty margin of at least 30 px.
- **The four glyphs:**
  - `lose_fat`: a descending projection curve, as in Stitch s43. It starts at a lime "today" dot and ends at a lavender "goal" ring, with a lime-to-lavender gradient. Two light pulses run down the curve, and embers lift off it and cool from lime to lavender.
  - `build_muscle`: five rising lime pill bars in `#2a2a2a` tracks. A growth wave travels left to right, fibre striations show inside the fills, and a pulse fires up each bar. The tallest bar glows.
  - `recomp`: an infinity track with mirrored lime and lavender comets. They meet at the centre twice per loop, and each meeting fires a white "balance" flash.
  - `strength`: a front-on bumper plate with three grip slots and a lime collar. It turns 120° per loop, which closes the loop. Once per loop a heavy impact plays: a squash spring, a collar flare and lime + lavender shockwaves.
- **Where:** goal picker cards (`s03_goal`).
- **Tokens:** `surface-container-low`, `surface-container-high`, `surface-container-highest`, `primary-fixed`, `primary-fixed-dim`, `secondary`, `secondary-fixed`, `#ffffff`.

### 4. `generating_week/` (seamless, 6.0 s, 720×1280)

- **Purpose:** "AI is building your week". It plays on `s11_generating_week` while the plan is generated.
- **Motion:**
  1. Seven day capsules sit in `surface-container` with `#2a2a2a` hairlines, as in the s11 capsules.
  2. A lime scan beam with a soft trail sweeps left to right.
  3. Each column it passes activates. Its capsule lifts to `surface-container-high`, the day node lights (lime for lift, lavender for recovery, neutral for rest) and set pills drop in and stack: M5 · T2 (recovery) · W4 · T rest · F5 · S3 · S1 (recovery).
  4. The full week holds, then clears softly back to the idle frame-0 state.
- **Layout:** the art sits in the middle band (about 40–66% height). Copy can go above and below.
- **Tokens:** `surface`, `surface-container`, `surface-container-high`, `surface-container-highest`, `outline-variant`, `on-surface-variant`, `primary-fixed`, `secondary`.

### 5. `commit_success/` (once, 1.4 s, 720×1280)

- **Purpose:** the success burst after "Hold to commit" completes (`s43_onboarding_timeline`).
- **Motion:**
  1. A lime ring closes clockwise from 12 o'clock, continuing the hold progress.
  2. The ring floods into a lime disc with a slight overshoot.
  3. A dark `#131313` check draws on the disc. Per DESIGN.md, ink on lime is dark.
  4. Twelve lime and lavender rays and a lime shockwave release, over a halo that settles.
  5. The last 0.45 s holds a resting disc and check.
- **Background:** everything outside the burst is untouched `#131313`, so it reads as transparent over the dark screen. Overlay it full-screen, or centre it on the button's position.
- **Tokens:** `surface`, `primary-fixed`, `secondary`.

## Source layout

```
motion/
  build.sh                 render masters + encode + posters
  renders/                 shipped MP4 + poster PNG per clip
  splash_sting/            index.html, assets/fonts/SpaceGrotesk-700-latin.woff2
  welcome_loop/            index.html (canvas, render-from-time)
  goal_loops/              index.html + goals.js (canvas, `goal` variable)
  generating_week/         index.html + week.js (DOM + GSAP)
  commit_success/          index.html (SVG + GSAP)
```

Preview any clip with `cd motion/<name> && npx hyperframes preview`. Validate it with `npx hyperframes check`.

Known `check` warnings, all deliberate:

- `nested_structure_needs_subcomposition`: each clip is a single-scene unit.
- `first_frame_empty` on the once-clips and on `generating_week`: they build from an empty surface on purpose.
- `line_unread` on the splash wordmark: the app holds the final frame.
