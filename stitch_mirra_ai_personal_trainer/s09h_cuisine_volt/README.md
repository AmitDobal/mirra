# S09h — Cuisines (multi-select)

Project `16036285274438790381` · prompt `stitch/prompts/s09h_cuisine_volt.md` · Stitch screen `1ceb6e3ce06d45798533bc98e3b8c94d` (MOBILE, 390pt).

Purpose: PLAN step 18. At least one; `Other` opens a text field. Build: AMI-196. Arch: `docs/03-engineering/onboarding-v3-volt.md`.

Visible copy: **6 words** (rule in arch §0: Volt bubble + helper + buttons; option labels, numbers, units, header chrome and legal lines not counted).

## Passes
1. Generate: copy and layout right, DESKTOP canvas (2560 wide, phone column centred).
2. Edit (full prompt spec): still DESKTOP.
3. Edit from 2 (full prompt spec): MOBILE. Pass.

## Deviations
- `Mediterranean` truncates to `Mediterra…` in Stitch; build must show the full label (wrap or label-lg).
- `code.html` carries the full Kinetic Tailwind theme; build from tokens, not from its classes.

Files: `screen.png`, `code.html`, `stitch.json`.
