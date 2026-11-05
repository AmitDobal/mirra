# S03c — Goal (Volt asks, tiles answer, auto-advance)

Project `16036285274438790381` · prompt `stitch/prompts/s03c_goal_volt.md` · Stitch screen `10591d7a55a242e1a01075748919a2c9` (MOBILE, 390pt).

Purpose: Quiz step 1. Single pick auto-advances 350 ms after Volt reacts, so there is no Continue button. Rendered at the moment `Lose fat` was tapped: Volt cheers. Build: AMI-195. Arch: `docs/03-engineering/onboarding-v3-volt.md`.

Visible copy: **3 words** (rule in arch §0: Volt bubble + helper + buttons; option labels, numbers, units, header chrome and legal lines not counted).

## Passes
1. Generate: copy and layout right, Volt in cheer, DESKTOP canvas (2560 wide, phone column centred).
2. Edit (frame + token list only): still DESKTOP, Volt lost cheer. Discarded.
3. Edit from 1 with the full prompt spec: MOBILE, cheer eyes kept. Pass.

## Deviations
- `TRAINING` and `PLAN` header labels touch; Volt body is taller than the 1.25 ratio. Build from `volt-spec.ts` and the header model, not the pixels.
- `code.html` carries the full Kinetic Tailwind theme; build from tokens, not from its classes.

Files: `screen.png`, `code.html`, `stitch.json`.
