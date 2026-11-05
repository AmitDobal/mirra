# AMI-185 — Motion assets: HyperFrames sources, render pipeline, v1 clips

**Wave 1** · parallel with AMI-186, AMI-187 · **Depends:** style board approved (PM + user) on branch `design/motion-r3` (worktree `../mirra-motion-r3`, motion agent prototype) · Arch `docs/03-engineering/onboarding-v2-motion.md` §3, §4

## Why
The user asked for classy motion graphics made with HyperFrames inside the app. Brand moments (splash, welcome, goal tiles, generating, tier-up) get short silent loops; the app plays them with `expo-video` (AMI-187).

## Scope
1. Start from the style board on `design/motion-r3`. Keep its approved look; refine to the §3 style rules (one focal motion, `power3.out`/`expo.out`, no bounce, lime as one accent beat, no people, no glow blobs, no particles, no baked copy except the `Mirra` wordmark).
2. Sources under `motion/`: `_shared/kinetic.css` (DESIGN.md tokens as CSS vars, the only file with hex), `splash-sting/`, `welcome-hero/`, `goal-tiles/` (one project, `goal` variable: `lose-fat | build-muscle | recomp | strength | consistency`, rendered with `--batch`), `generating-blueprint/`, `tier-sweep/`. Each is a valid HyperFrames project (`npx hyperframes check` clean).
3. `scripts/motion/render.mjs` per §4.1: render → ffmpeg transcode (H.264 High, yuv420p, `-an`, `+faststart`, bt709 tags, per-clip CRF) → `.webp` poster at `posterAt` → gates (per-clip size, total ≤ 2.5 MB, loop seam SSIM ≥ 0.98, corner colour ±2 of slot token, no hex outside `kinetic.css`) → writes `apps/mobile/assets/motion/*` and generates `apps/mobile/src/motion/clips.generated.ts` (literal `require`s + `{ id, w, h, durationMs, loop, bgToken, bytes }`, typed `MotionClipId` union). Root `package.json` script `motion:render`. `.motion-out/` in `.gitignore`.
4. Render all 9 clips at the §4.3 sizes and budgets. Loops seamless; one-shots end on a hold frame (splash end frame = Stitch S01 static).

## File ownership
`motion/**` (new) · `scripts/motion/**` (new) · `apps/mobile/assets/motion/**` (new) · `apps/mobile/src/motion/clips.generated.ts` (new, script output only) · root `package.json` (one script line) · `.gitignore` (one line).

## Acceptance criteria
1. `npm run motion:render` from clean renders every clip; a second run is byte-stable or within ±1 % size.
2. Gate output table (id, px, s, KB, SSIM, corner Δ) pasted in the PR; all pass; total ≤ 2.5 MB.
3. `docs/smoke/ami-185/`: contact sheet per clip (0/25/50/75/100 %) beside the Stitch `screen.png` of its slot (S01b, S02d, S03b, S11b, S38), plus each MP4 played in QuickTime and a 1-line note per clip on the style rules.
4. No hex in compositions outside `_shared/kinetic.css`; no text in clips except the splash wordmark.
5. `clips.generated.ts` typechecks in `@mirra/mobile` (`npm run typecheck -w @mirra/mobile`).

## Path index
`stitch_mirra_ai_personal_trainer/kinetic_performance/DESIGN.md`, Stitch `s01_splash`, `s02_welcome_hook_v2`, `s03_goal`, `s11_generating_week/code.html`, `s38_workout_complete_tier_up`, new prompts `stitch/prompts/s01b_*`, `s02d_*`, `s03b_*`, `s11b_*`. HyperFrames skills: `hyperframes`, `hyperframes-cli`, `motion-graphics`.
