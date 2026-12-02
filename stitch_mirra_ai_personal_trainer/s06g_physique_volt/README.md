# S06g — Which look (physique, auto-advance)

Project `16036285274438790381` · prompt `stitch/prompts/s06g_physique_volt.md` · Stitch screen `893db872ae5d4049af7179c3af3c027a` (MOBILE, 390pt).

Purpose: Quiz step 9 (hidden for get-consistent). Female variant drawn: photo order from `physiqueOrder(ctx)`. Single pick auto-advances; Skip available. Build: AMI-195. Arch: `docs/03-engineering/onboarding-v3-volt.md`.

Visible copy: **6 words** (rule in arch §0: Volt bubble + helper + buttons; option labels, numbers, units, header chrome and legal lines not counted).

## Passes
1. Generate: copy and layout right, but stick figures instead of photos, DESKTOP canvas (2560 wide, phone column centred).
2. Edit (full prompt spec + photo request): real cut-out photos (also exported as `photo-1..5.png`), still DESKTOP.
3. Edit from 2: MOBILE, photos kept. Pass.

## Deviations
- Volt eyes sit at mid-body instead of 38 % from the top. Photos are Stitch-generated references; source licensed equivalents via `imagery.ts`.
- `code.html` carries the full Kinetic Tailwind theme; build from tokens, not from its classes.

Files: `screen.png`, `code.html`, `stitch.json`.
