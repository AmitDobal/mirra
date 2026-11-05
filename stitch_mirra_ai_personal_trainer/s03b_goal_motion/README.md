# S03b — Goal select with per-goal motion

Project `16036285274438790381` · prompt `stitch/prompts/s03b_goal_motion.md` · Stitch screen `98137b83dbb349a8b8704d9794d47409` (MOBILE, 390pt wide).

Purpose: first quiz step. The 350×160 slot plays the loop of the selected goal (`goal-lose-fat`, `goal-build-muscle`, `goal-recomp`, `goal-strength`, `goal-consistency`). Rendered with Build muscle selected. Shows the shared v2 quiz header (`STEP 1 / 12`, 8% track). Arch: `docs/03-engineering/onboarding-v2-motion.md` §2.3, §3, §5. Build: AMI-189.

## Passes
1. Generate: pass. Five goals with exact copy (`Get stronger` replaces "Performance"), lime selected state, footer note.

## Deviations
- Unselected rows carry the 1px `#2a2a2a` card hairline (DESIGN.md card rule); prompt did not mention it.
- Slot label uppercases the clip id (`GOAL-BUILD-MUSCLE`). Build note only.
- `code.html` carries the full Kinetic Tailwind theme (unused tokens).

Files: `screen.png`, `code.html`, `stitch.json`.
