# S11c — Building your week (Volt thinks)

Project `16036285274438790381` · prompt `stitch/prompts/s11c_generating_volt.md` · Stitch screen `b282bf7fbf29424cbd11de4f1af86f63` (MOBILE, 390pt).

Purpose: After the quiz. Slot plays `volt-think` (loop: Volt tilts and looks up while day blocks stack). Status line is driven by the real job (goal-specific 2–3 words). Build: AMI-197. Arch: `docs/03-engineering/onboarding-v3-volt.md`.

Visible copy: **6 words** (rule in arch §0: Volt bubble + helper + buttons; option labels, numbers, units, header chrome and legal lines not counted).

## Passes
1. Generate: copy and layout right, DESKTOP canvas (2560 wide, phone column centred).
2. Edit (full prompt spec repeated, token list included): MOBILE 390pt frame, copy unchanged. Pass.

## Deviations
- Think-state Volt is wider than the 1.25 ratio inside the slot (clip art, AMI-193 uses `volt-spec.ts`).
- `code.html` carries the full Kinetic Tailwind theme; build from tokens, not from its classes.

Files: `screen.png`, `code.html`, `stitch.json`.
