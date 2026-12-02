# AMI-198 — Onboarding v3 headless E2E, word audit, Stitch parity sweep

**Wave 3** · **Depends:** AMI-191, AMI-195, AMI-196, AMI-197 merged on the integrate branch · Arch `onboarding-v3-volt.md` §1–§4

## Scope
1. Update `e2e/maestro/onboarding-fresh.yaml` (from `infra/headless-e2e`) to the v3 flow and add three persona runs: lose_fat/female/29 (20 questions + 6 give-backs), performance/male/1–2 yrs (18 + 5), consistent/prefer_not/16 (14 + 4). Assert header `n/N` at each step, give-back texts, and the final `PUT /v1/onboarding` body (`flowVersion: "onb-v3"`).
2. Word audit script `scripts/stitch/word-audit.mjs`: reads the accessibility hierarchy dumps from the run and fails any screen over 15 words by the arch §0 rule.
3. Timing: median time per question from the recordings (target ≤4 s; report only).
4. Stitch parity sweep: one screenshot per v3 screen (390 + SE + Android) next to its Stitch `screen.png` in `docs/smoke/ami-198/`, list deviations.
5. Asset cleanup if unused: `splash-sting`, `welcome-hero`, `generating-blueprint`, `goal-*` (ask AMI-193's script to drop them; never hand-edit the manifest).

## File ownership
`e2e/maestro/onboarding-fresh.yaml`, `e2e/maestro/onboarding-v3-*.yaml` (after AMI-195/196 merge), `scripts/stitch/word-audit.mjs` (new), `docs/smoke/ami-198/**`.

## Acceptance criteria
1. `npm run e2e:ios` (idb) and `npm run e2e:android` (Maestro) pass all three personas on fresh devices, headless; the host mouse and keyboard are never used.
2. Word audit passes on every screen; reduced-motion run passes too.
3. Deviation list is empty or each item has a follow-up ticket.

## Path index
`docs/03-engineering/testing-e2e.md` (branch `infra/headless-e2e`), `e2e/**`, arch v3, Stitch v3 folders.
