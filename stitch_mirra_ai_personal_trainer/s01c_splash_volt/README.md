# S01c — Splash: Volt forms from the energy line

Project `16036285274438790381` · prompt `stitch/prompts/s01c_splash_volt.md` · Stitch screen `f7e61f7677214c798dc09434e9922f6d` (MOBILE, 390pt).

Purpose: Cold start. Clip `volt-splash` (one-shot): a lime energy line ignites, the `MIRRA` letters rise, then the line contracts into Volt. Draw the clip's LAST frame, which is also the static fallback. Build: AMI-197. Arch: `docs/03-engineering/onboarding-v3-volt.md`.

Visible copy: **1 words** (rule in arch §0: Volt bubble + helper + buttons; option labels, numbers, units, header chrome and legal lines not counted).

## Passes
1. Generate: copy and layout right, DESKTOP canvas (2560 wide, phone column centred).
2. Edit (frame + token list only): MOBILE but invented a `SYNCING WITH MIRRA` pill, a tagline and a wide Volt. Discarded.
3. Edit from 1 with the full prompt spec: MOBILE, only Volt + `MIRRA`. Pass.

## Deviations
- Export has thin black bands at the very top and bottom (frame artifact, not UI).
- `code.html` carries the full Kinetic Tailwind theme; build from tokens, not from its classes.

Files: `screen.png`, `code.html`, `stitch.json`.
