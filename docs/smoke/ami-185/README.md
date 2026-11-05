# AMI-185 — motion clips smoke

`npm run motion:render` from a clean `.motion-out/` passes every gate. A second run is byte-identical: the `shasum` of every file in `apps/mobile/assets/motion/` matches.

| id | px | s | loop | KB | budget KB | poster KB | SSIM seam | corner Δ |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| splash-sting | 720x720 | 1.8 | once | 36.5 | 150 | 2.7 | - | 0 |
| welcome-hero | 720x576 | 6.0 | loop | 376.4 | 450 | 17.5 | 1.0000 | 1 |
| goal-lose-fat | 720x336 | 4.0 | loop | 40.0 | 160 | 2.5 | 1.0000 | 1 |
| goal-build-muscle | 720x336 | 4.0 | loop | 38.2 | 160 | 2.4 | 1.0000 | 1 |
| goal-recomp | 720x336 | 4.0 | loop | 127.5 | 160 | 2.4 | 1.0000 | 1 |
| goal-strength | 720x336 | 4.0 | loop | 48.0 | 160 | 2.3 | 1.0000 | 1 |
| goal-consistency | 720x336 | 4.0 | loop | 70.9 | 160 | 3.6 | 1.0000 | 1 |
| generating-blueprint | 720x720 | 6.0 | loop | 157.0 | 400 | 2.5 | 1.0000 | 1 |
| tier-sweep | 720x528 | 1.5 | once | 39.7 | 180 | 2.4 | - | 1 |

**Total (MP4 + posters): 0.996 MB of the 2.5 MB cap.**

- **SSIM seam:** frame at `t = D` vs frame 0. It is measured on a staged copy, because HyperFrames hides clips at `t ≥ D`.
- **Corner Δ:** the maximum channel difference from the slot token. It covers the first and last decoded frames and the poster.

Each `<id>.jpg` is a contact sheet of the shipped MP4 at 0 / 25 / 50 / 75 / 100 %.

Still to do:

- **Stitch side-by-sides.** S01b, S02d, S03b and S11b are not exported yet, so the side-by-side images wait for the Stitch exports.
- **Device recordings.** QuickTime and on-device recordings come from AMI-189, AMI-190 and AMI-191 when they mount the clips.

Style notes, one per clip:

- **splash-sting:** one focal beat (the line becomes the bar), `expo.out`/`power3.inOut`. The end frame is the s01 lockup.
- **welcome-hero:** the ribbons are the single focus. The style-board particle field was removed per §3 "no particles".
- **goal-lose-fat:** curve plus pulses. The style-board embers were removed per §3. Dashed structure hairlines were added.
- **goal-build-muscle:** bars with a growth wave. Lime is the accent and `#2a2a2a` tracks give the structure.
- **goal-recomp:** mirrored comets with one balance flash per crossing. The track is widened for the 350×160 tile.
- **goal-strength:** a turning plate with one impact per loop.
- **goal-consistency (new):** a week ring with one comet and a check when the week closes. Same family look on `surface-container-low`.
- **generating-blueprint:** a scan beam that builds the week, holds it and clears it.
- **tier-sweep (new):** tier-neutral. One lime beat (the shockwave), with lavender ticks for structure. It holds the last frame for the badge.
