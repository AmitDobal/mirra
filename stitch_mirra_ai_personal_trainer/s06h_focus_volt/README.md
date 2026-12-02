# S06h — Focus areas (split from physique)

Project `16036285274438790381` · prompt `stitch/prompts/s06h_focus_volt.md` · Stitch screen `d1c172e6c54f4aa49374c08d304d40f4` (MOBILE, 390pt).

Purpose: Quiz step 10 (hidden for get-consistent). Up to 3; tap the figure or the chips. Build: AMI-195. Arch: `docs/03-engineering/onboarding-v3-volt.md`.

Visible copy: **6 words** (rule in arch §0: Volt bubble + helper + buttons; option labels, numbers, units, header chrome and legal lines not counted).

## Passes
1. Generate: copy and layout right, DESKTOP canvas (2560 wide, phone column centred).
2. Edit (full prompt spec repeated, token list included): MOBILE 390pt frame, copy unchanged. Pass.

## Deviations
- Body figure is blocky; the build uses `AnatomyFigure` (AMI-162).
- `code.html` carries the full Kinetic Tailwind theme; build from tokens, not from its classes.

Files: `screen.png`, `code.html`, `stitch.json`.
